// Plant care sample for the writer tests.
const layer = (id, label, standard, reason, basedOn, alternative, choice = null, adr = null) => ({
  id, label, standard, proposal: !alternative ? 'notApplicable' : choice ? 'change' : 'keep',
  choice, reason, basedOn, alternatives: alternative ? [{
    name: alternative, for: 'Familiar to many developers', against: 'Outside the standard; a second toolchain to maintain',
  }] : [], adr,
});

const layers = [
  layer("language-runtime", "Language and runtime", "Swift; C# on .NET 10; TypeScript", "Mobile reminders", ["Q-07","Q-13"], "Kotlin Multiplatform"),
  layer("backend", "Backend", ".NET 10 modular monolith on Azure Functions", "Daily jobs", ["Q-12","Q-15"], "Node.js Azure Functions"),
  layer("frontend-mobile", "Frontend or mobile", "SwiftUI; Next.js for web", "Mobile only", ["Q-07"], "SwiftUI plus a Next.js web view", "SwiftUI only", "Plant care ships no web front end"),
  layer("data-storage", "Data and storage", "Cosmos DB Serverless, off by default", "Small data set", ["Q-12"], "Cosmos DB Serverless", "Azure Table Storage", "Store plants in Azure Table Storage"),
  layer("hosting-iac", "Hosting and infrastructure (IaC)", "Azure, Bicep, francecentral", "Default region", ["Q-13"], "Terraform"),
  layer("ci-cd", "CI/CD", "GitHub Actions with OIDC; TestFlight through Fastlane", "Standard delivery", ["Q-18"], "Xcode Cloud"),
  layer("testing", "Testing", "Unit, integration and contract tests; 80% coverage", "Offline tests", ["Q-12"], "Swift Testing only"),
  layer("identity-security", "Identity and security", "Managed identity, Key Vault, private networking", "Private data", ["Q-16"], "Entra External ID"),
  layer("ai-agents", "AI and agent frameworks", "OpenAI server-side; Microsoft Agent Framework (.NET)", "No AI", ["Q-14"], null),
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
