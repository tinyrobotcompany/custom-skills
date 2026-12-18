// Switchboard's plant-care-a1 example. All active layers share the same sample fact and trade-offs.
const layer = (id, label, standard, reason, basedOn, alternative, choice = null, adr = null) => ({
  id, label, standard, proposal: !alternative ? 'notApplicable' : choice ? 'change' : 'keep',
  choice, reason, basedOn, alternatives: alternative ? [{
    name: alternative, for: 'Familiar to many developers', against: 'Outside the standard; a second toolchain to maintain',
  }] : [], adr,
});

const layers = [
  layer("language-runtime", "Language and runtime", "Swift; C# on .NET 10; TypeScript", "An iPhone app with a small backend (Q-07, Q-13)", ["Q-07","Q-13"], "Kotlin Multiplatform"),
  layer("backend", "Backend", ".NET 10 modular monolith on Azure Functions", "Reminders need a scheduled job; cost must stay minimal (Q-12, Q-15)", ["Q-12","Q-15"], "Node.js Azure Functions"),
  layer("frontend-mobile", "Frontend or mobile", "SwiftUI; Next.js for web", "No web front end is wanted (Q-07)", ["Q-07"], "SwiftUI plus a Next.js web view", "SwiftUI only", "Plant care ships no web front end"),
  layer("data-storage", "Data and storage", "Cosmos DB Serverless, off by default", "Few records per user; Table Storage costs less than Cosmos DB Serverless (Q-12)", ["Q-12"], "Cosmos DB Serverless", "Azure Table Storage", "Store plants in Azure Table Storage"),
  layer("hosting-iac", "Hosting and infrastructure (IaC)", "Azure, Bicep, francecentral", "No other region is needed (Q-13)", ["Q-13"], "Terraform"),
  layer("ci-cd", "CI/CD", "GitHub Actions with OIDC; TestFlight through Fastlane", "The standard delivery path fits (Q-18)", ["Q-18"], "Xcode Cloud"),
  layer("testing", "Testing", "Unit, integration and contract tests; 80% coverage", "No constraint differs from the standard (Q-12)", ["Q-12"], "Swift Testing only"),
  layer("identity-security", "Identity and security", "Managed identity, Key Vault, private networking", "Accounts are per user (Q-16)", ["Q-16"], "Entra External ID"),
  layer("ai-agents", "AI and agent frameworks", "OpenAI server-side; Microsoft Agent Framework (.NET)", "The app uses no AI (Q-14)", ["Q-14"], null),
];

export default {
  schemaVersion: 1, planId: 'plant-care',
  standard: {"file":"~/.codex/AGENTS.md","section":"11. Preferred technology stack","readAt":"2026-12-14T10:20:00Z","sha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"},
  layers,
  facts: layers.filter(l => l.proposal !== 'notApplicable').map(({ id }) => ({
    layer: id, fact: ".NET 10 is supported until November 2028",
    source: "https://learn.microsoft.com/dotnet/core/releases-and-support", checkedAt: "2026-12-14",
  })),
  standardChanges: [],
};
