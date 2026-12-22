const initial = () => ({
  agents: [
    ["Chief", "Personal assistant", "Help me decide what to do next"],
    ["Mira", "Researcher", "Compare three suppliers", false],
    ["Otis", "Launch planner", "Plan the first drop"],
    ["Lumi", "Designer", "Prepare three shirt colors"],
  ],
  groups: [
    {
      name: "Kite launch",
      ids: [1, 2, 3],
      job: "Plan our first run of 50 shirts.",
      saved: true,
    },
  ],
  messages: {},
  price: null,
  approved: false,
  revision: 1,
  notes: [],
  reminder: true,
  memory: false,
  colors: [0, 1, 2, 3],
});
if (typeof module !== "undefined") module.exports = initial;
