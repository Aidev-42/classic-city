# The economy

There are 10,000,000 SOLC of play money and none is ever made up. Every coin is in the reserve, in a player's hands or in a pool.

- The reserve supports people while a city is small and its purse is thin, and gives more as a city grows: for the first sixty people nearly all of it, for the others about a tenth each while the reserve is well filled. That extra gets smaller below three fifths of the reserve and stops at a quarter, so that it never takes from newcomers. It gives at most a fixed part of what it holds, so it cannot run dry.
- There are 10,000,000 SOLC for ten cities or for fifty thousand. The emptier the reserve, the more it looks after thin purses first: at half of it a full purse counts eight times as much. A young city always gets what it needs to begin.
- A city that nobody has played for two weeks lends its SOLC to the reserve. When its owner is back, all of it is there.
- People spend what they have. What the city's own homes, farms, shops and venues offer stays in town. Of the rest, half stays in people's pockets for the next time, and half goes back to the reserve.
- Wages and repairs are paid out of the tills of the whole city first, and only when those are empty out of the player's purse. Wages go to the people. Building work pays local builders. So do the repairs of a small purse. The fuller the purse, the more of them goes to builders from outside, back to the reserve: a quarter at 7,000 SOLC in a small city, and never more than half. Half of the network fees go back too.
- A large city needs more money for its wages, so it may hold more before it counts as rich: twice as much at about 560 people, three times at 1,300, and never more than six times.
- The last coins stay with the owner of a large city, a quarter of a SOLC for each person and at most 150. If the tills cannot pay everybody, a fifth of what is in them goes there first. So there is always enough for the building that is missing.
- A level more costs 60% of a new building in repairs. A workshop that can make nothing, because the stock is full or something is missing, rests and pays no wages.
- Wages go round: people spend them where they earned them. So a larger city takes more and pays more, and what stays with its owner is the support, less what is spent in other towns, less the builders from outside. A city six times as large keeps about twice as much.
- In a large city people spend less of their money on rent, and more in shops, on food and on going out. The more of it a city offers, the more stays in town. The larger the city, the more it earns, even when there is not enough to do for everybody in the evening.
- While nobody plays, a city earns a little: at most 150 SOLC, and less the more its owner holds. The daily order, goals and votes are paid from the reserve too, and less when the reserve is low or the player already holds a lot.
- Goals give up to 15 SOLC for each first step, 40 for each goal of the day, 40 more for all three, and 120 for each goal of the week.
- **City accounts** (press I, or tap the SOLC number) shows what comes in and what goes out a minute, for the city and for each building, and what to do about it. It also says when the purse is empty, or soon will be, and wages stay unpaid, and unlocks enough SOLC from staking for ten minutes with one tap.
- After six hours of play in a day, or while the player rests, the city works at a quarter: it earns a quarter, and pays a quarter of the wages and repairs.
- **Your city** shows where goods and SOLC came from and where they went, and how full the reserve is.
- Players can lend to the market and earn its fees, stake or delegate, and vote on the market fee, on who gets more support and on the Genesis bonus.

A simulation with the same formulas ran for many worlds. Everybody finishes all goals in it.

| Cities | Played                                  | Days | Reserve at the end | Support | A newcomer has 30 people after |
| ------ | --------------------------------------- | ---- | ------------------ | ------- | ------------------------------ |
| 1,500  | 8 hours a day, nobody stops             | 60   | 36%                | 100%    | 20 minutes                     |
| 10,000 | 8 hours a day, nobody stops             | 60   | 9%                 | 86%     | 24 minutes                     |
| 20,000 | 2 hours a day, 80% stop after some days | 180  | 39%                | 100%    | 21 minutes                     |
| 50,000 | 1 hour a day, 85% stop after some days  | 60   | 30%                | 100%    | 21 to 24 minutes               |

While the 50,000 arrived, the reserve once fell to 1% and support to 93%. With many cities each one holds less: 10,000,000 SOLC are 1,000 for each of 10,000. If very many owners came back on the same day, support would drop until the money is back in the reserve. Real players may behave differently, so watch **Together, Economy**.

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
