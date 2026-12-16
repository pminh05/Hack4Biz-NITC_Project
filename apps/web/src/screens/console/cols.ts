import { proportional } from '@astryxdesign/core/Table';

// Table column widths for the console. Astryx gives each proportional column a 120 px floor and scales the
// whole table up until every column meets its floor, so a narrow column (share 0.8) widens a 9-column table
// past the card. Here each floor follows its share: the table fits the card and only scrolls when the card
// itself is narrower than `floor` px per share.

/** A proportional column whose floor is `floor` px per unit of share. */
export const share = (n: number, floor = 56) => proportional(n, { minWidth: Math.round(n * floor) });
