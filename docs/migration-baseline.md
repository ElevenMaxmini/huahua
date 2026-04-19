# Migration Baseline

This project is the new Cocos Creator migration target for Huahua.

Locked gameplay decisions:

- Single tap marks `X`
- Double tap places a flower
- Non-solution cells use a faster single-tap delay
- Solution cells keep the current double-tap window
- Idle flower animation stays alive, but should not force full-page refresh
- Win settlement must wait until the final flower reveal finishes

Initial migration priority:

1. Board domain logic
2. Input intent resolver
3. Tutorial flow state machine
4. Update scheduler lanes
5. Board scene composition
