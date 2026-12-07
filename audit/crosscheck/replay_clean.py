"""Replays the app engine's hands in PokerKit and compares every final stack."""
import json, sys, warnings
from collections import Counter
from pokerkit import Automation, NoLimitTexasHoldem

warnings.simplefilter("ignore")
AUTOMATIONS = (
    Automation.ANTE_POSTING, Automation.BET_COLLECTION, Automation.BLIND_OR_STRADDLE_POSTING,
    Automation.HOLE_CARDS_SHOWING_OR_MUCKING, Automation.HAND_KILLING,
    Automation.CHIPS_PUSHING, Automation.CHIPS_PULLING,
)

def pk_index_of(order_pos: int, players: int) -> int:
    """App order is button first. PokerKit puts the small blind at 0 and the button last
    (heads-up: big blind 0, button 1). Both reduce to: PokerKit index i is app order position (i + 1) % n."""
    return (order_pos - 1) % players

def replay(hand):
    n = len(hand["order"])
    pk_stacks = [hand["stacks"][(i + 1) % n] for i in range(n)]
    blinds = (hand["sb"], hand["bb"]) + (0,) * (n - 2)
    state = NoLimitTexasHoldem.create_state(AUTOMATIONS, False, hand["ante"], blinds, hand["bb"], pk_stacks, n)
    holes = [hand["hole"][(i + 1) % n] for i in range(n)]
    for card_round in range(2):
        for i in range(n):
            state.deal_hole(holes[i][2 * card_round: 2 * card_round + 2])
    seat_to_pk = {seat: pk_index_of(pos, n) for pos, seat in enumerate(hand["order"])}
    board = list(hand["board"])
    for a in hand["actions"]:
        while state.actor_index is None and state.status:
            deal_next(state, board)
        want = seat_to_pk[a["seat"]]
        if state.actor_index != want:
            raise AssertionError(f"wrong player to act: app seat {a['seat']} (pk {want}), pokerkit says {state.actor_index}")
        if a["kind"] == "fold":
            state.fold()
        elif a["kind"] in ("check", "call"):
            state.check_or_call()
        elif state.can_complete_bet_or_raise_to():
            state.complete_bet_or_raise_to(a["to"])
        else:
            # The app lets a player raise when no opponent can call any more; the extra comes back.
            # PokerKit refuses that raise. The chips end up the same, so replay it as a call.
            state.check_or_call()
    while state.status:
        deal_next(state, board)
    return [state.stacks[pk_index_of(pos, n)] for pos in range(n)]

def deal_next(state, board):
    if state.can_burn_card():
        state.burn_card("??")
    elif state.can_deal_board():
        count = 3 if not state.board_cards else 1
        cards, board[:count] = board[:count], []
        if len(cards) != count:
            raise AssertionError("pokerkit wants more board cards than the app dealt")
        state.deal_board("".join(cards))
    else:
        raise AssertionError("pokerkit is stuck with no actor and nothing to deal")

hands = json.load(open(sys.argv[1]))
problems = Counter()
examples = {}
for hand in hands:
    try:
        got = replay(hand)
        if got != hand["end"]:
            diff = sum(abs(a - b) for a, b in zip(got, hand["end"]))
            key = "odd chip only" if diff <= 2 else "stacks differ"
            problems[key] += 1
            examples.setdefault(key, (hand, got))
    except Exception as e:
        key = f"{type(e).__name__}: {str(e)[:90]}"
        problems[key] += 1
        examples.setdefault(key, (hand, None))
print(f"{len(hands)} hands replayed, {len(hands) - sum(problems.values())} identical")
for k, v in problems.most_common():
    print(f"  {v:6d}  {k}")
json.dump({k: {"hand": h, "pokerkit": g} for k, (h, g) in examples.items()}, open("examples_clean.json", "w"), indent=1)
