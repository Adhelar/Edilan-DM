const defaults = {
  items: [
    {
      name: "Potion of Healing",
      desc: "Regain 2d4 + 2 hit points.",
      price: 50,
    },
    {
      name: "Longsword",
      desc: "1d8 slashing damage. Versatile (1d10).",
      price: 15,
    },
  ],
  tables: [
    {
      name: "Road Encounters",
      events: [
        {
          a: 91,
          b: 99,
          name: "A Stranger in Need",
          fields: [
            {
              name: "Qui ?",
              options: [
                { text: "Un alchimiste", weight: 1 },
                { text: "Un marchand", weight: 1 },
              ],
            },
            {
              name: "Pourquoi ?",
              options: [
                { text: "Attaqué par des brigands", weight: 1 },
                { text: "Accident de chariot", weight: 1 },
              ],
            },
          ],
        },
      ],
    },
  ],
  cities: [{ name: "Garde Chastel", mult: 100 }],
  history: [],
};
