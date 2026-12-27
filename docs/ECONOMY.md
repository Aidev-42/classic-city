# The economy

There are 10,000,000 SOLC of play money and none is ever made up. Every coin is in the reserve, in a player's hands or in a pool.

- The reserve supports people while a city is small and its purse is thin. It gives at most a fixed part of what it holds, so it cannot run dry.
- People spend what they have. What the city's own homes, farms, shops and venues offer stays in town. The rest goes back to the reserve.
- Wages and repairs are paid out of the tills of the whole city first, and only when those are empty out of the player's purse. Wages go to the people. Building work pays local builders. Half of the repairs and network fees go back to the reserve.
- While nobody plays, a city earns a little: at most 150 SOLC, and less the more its owner holds. The daily order, goals and votes are paid from the reserve too, and less when the reserve is low or the player already holds a lot.
- Goals give up to 15 SOLC for each first step, 40 for each goal of the day, 40 more for all three, and 120 for each goal of the week.
- **City accounts** (press I, or tap the SOLC number) shows what comes in and what goes out a minute, for the city and for each building, and what to do about it.
- After six hours of play in a day, or while the player rests, the city works at a quarter: it earns a quarter, and pays a quarter of the wages and repairs.
- **Your city** shows where goods and SOLC came from and where they went, and how full the reserve is.
- Players can lend to the market and earn its fees, stake or delegate, and vote on the market fee, on who gets more support and on the Genesis bonus.

A simulation with the same formulas ran for 300 cities over 180 days and 1,500 cities over 60 days. The reserve settled at about 66% and 4.4% of the supply. At 1,500 cities, support was still at 55%. Everybody finished all goals in it. It assumes that a third of the players are online at any time. Real players may behave differently, so watch **Together, Economy** after the launch.

Run it yourself with `npm run simulate`. The formulas are in `game/src/18-economy-model.js`, and the limits that the server enforces are in `server/rules.js`.

## The server's own books

The economy runs in each player's browser, so the server does not believe what it is told. `server/ledger.js` works out what every city can have at most:

- **In:** a minute of support for the people who fit into the homes, what the workshops make, 300 wood or stone for a minute of walking around, gifts, and what the market pays at its own price. Time away counts a quarter, for eight hours.
- **Out:** every building and upgrade at its price, gifts, trades, and what goes to Genesis.
- **Small things** such as goals, discoveries and neighbours who trade come out of pots that open only for somebody who moves: 500 SOLC a day, 360 a week, and 900 once in the life of a city.

If a building or a gift costs more than there can be, the whole change is refused. If a purse holds more than there can be, only the explained part counts for the others. An old save does not bring spent goods back.

## A fair day

A program that never sleeps must not get more than somebody who really plays, and ten accounts must not make the eleventh rich. So every city has the same limits, shown under **Together, Economy**. They start again at midnight UTC.

- By hand: 5,000 wood, 5,000 stone, 1,000 crystal and 1,000 chips a day.
- Full income for six hours of play a day. After that, and after ten minutes without a step, the city earns a quarter.
- 1,500 SOLC a day from selling goods, and 200 more than was paid for coins of other players.
- One city receives at most 300 goods and 300 SOLC a day as gifts, from everybody together. The rest arrives on the next days.
- Votes, the bonus for members of a community and signatures count only from cities that were played for an hour.
- At most twelve new cities an hour from one connection.

The numbers are in `server/ledger.js` and, a little smaller, in `game/src/26-fair.js`.
