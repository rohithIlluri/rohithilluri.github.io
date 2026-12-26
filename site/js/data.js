/** Crave's own demo listings, and the agent-registry catalogue as published in its repository. */
export const DISHES = [
 {
  "title": "Grandma's Famous Chocolate Chip Cookies",
  "price": 15,
  "left": 24,
  "category": "dessert",
  "img": "chocolate-chip-cookies",
  "cook": "Sarah's Kitchen",
  "place": "Downtown Brooklyn",
  "about": "Made with love using a 50-year-old family recipe. These cookies are soft, chewy, and loaded with premium chocolate chips.",
  "pickup": "Pickup weekdays after 5pm and weekends 10am to 6pm."
 },
 {
  "title": "Authentic Italian Lasagna",
  "price": 35,
  "left": 1,
  "category": "meal",
  "img": "homemade-lasagna",
  "cook": "Nonna Maria's Kitchen",
  "place": "Little Italy, Manhattan",
  "about": "Fresh pasta, homemade marinara, ricotta, mozzarella and ground beef. Serves 6 to 8.",
  "pickup": "Available Tuesday to Sunday. Best within 2 hours of pickup."
 },
 {
  "title": "Fresh Banana Bread Loaf",
  "price": 12,
  "left": 2,
  "category": "baked goods",
  "img": "banana-bread-loaf",
  "cook": "Baker's Delight",
  "place": "Park Slope, Brooklyn",
  "about": "Overripe bananas, walnuts and a hint of cinnamon. No preservatives.",
  "pickup": "Available all day. Keeps for 3 days."
 },
 {
  "title": "Spicy Thai Green Curry",
  "price": 18,
  "left": 3,
  "category": "meal",
  "img": "thai-curry-bowl",
  "cook": "Thai Kitchen NYC",
  "place": "Chinatown, Manhattan",
  "about": "Coconut milk, fresh vegetables and homemade curry paste. Medium spice.",
  "pickup": "Ready after 6pm. Rice included."
 },
 {
  "title": "Artisan Sourdough Bread",
  "price": 8,
  "left": 4,
  "category": "baked goods",
  "img": "rustic-sourdough-loaf",
  "cook": "Artisan Bread Co.",
  "place": "Williamsburg, Brooklyn",
  "about": "Golden crust and an airy interior, from a wild starter kept going for over 5 years.",
  "pickup": "Fresh daily at 2pm."
 },
 {
  "title": "Nutritious Vegan Buddha Bowl",
  "price": 14,
  "left": 5,
  "category": "healthy",
  "img": "vegan-buddha-bowl",
  "cook": "Green Eats",
  "place": "East Village, Manhattan",
  "about": "Quinoa, roasted sweet potato, avocado, chickpeas, kale and tahini dressing.",
  "pickup": "Lunch hours, 11am to 3pm. Dressing on the side."
 }
];

export const REGISTRY = [
 {
  "name": "io.github.modelcontextprotocol/filesystem",
  "displayName": "MCP Filesystem Server",
  "type": "mcp-server",
  "version": "0.6.2",
  "category": "devops",
  "trust": "curated",
  "keywords": [
   "filesystem",
   "files",
   "read",
   "write",
   "directories"
  ],
  "agentCompat": [
   "claude-code",
   "codex"
  ],
  "description": "Give Claude and Codex access to the local filesystem with configurable root directories.",
  "permissions": [
   "read_files",
   "write_files",
   "list_directories"
  ],
  "license": "MIT",
  "mcp": true,
  "scripts": false
 },
 {
  "name": "io.github.modelcontextprotocol/github",
  "displayName": "MCP GitHub Server",
  "type": "mcp-server",
  "version": "0.7.0",
  "category": "devops",
  "trust": "curated",
  "keywords": [
   "github",
   "git",
   "issues",
   "pull-requests",
   "repos"
  ],
  "agentCompat": [
   "claude-code",
   "codex"
  ],
  "description": "Full GitHub API via MCP: issues, PRs, commits, repos, search.",
  "permissions": [
   "github_read",
   "github_write"
  ],
  "license": "MIT",
  "mcp": true,
  "scripts": false
 },
 {
  "name": "io.github.modelcontextprotocol/memory",
  "displayName": "MCP Memory Server",
  "type": "mcp-server",
  "version": "0.6.3",
  "category": "productivity",
  "trust": "curated",
  "keywords": [
   "memory",
   "persistence",
   "storage",
   "knowledge-graph"
  ],
  "agentCompat": [
   "claude-code",
   "codex"
  ],
  "description": "Persistent key-value memory store for agents, backed by a local JSON file.",
  "permissions": [
   "read_files",
   "write_files"
  ],
  "license": "MIT",
  "mcp": true,
  "scripts": false
 },
 {
  "name": "io.github.modelcontextprotocol/postgres",
  "displayName": "MCP PostgreSQL Server",
  "type": "mcp-server",
  "version": "0.6.2",
  "category": "databases",
  "trust": "curated",
  "keywords": [
   "postgres",
   "postgresql",
   "sql",
   "database"
  ],
  "agentCompat": [
   "claude-code",
   "codex"
  ],
  "description": "Read-only PostgreSQL MCP server — query schemas and run SELECT statements.",
  "permissions": [
   "database_read"
  ],
  "license": "MIT",
  "mcp": true,
  "scripts": false
 },
 {
  "name": "io.github.modelcontextprotocol/puppeteer",
  "displayName": "MCP Puppeteer Server",
  "type": "mcp-server",
  "version": "0.6.2",
  "category": "web",
  "trust": "curated",
  "keywords": [
   "browser",
   "puppeteer",
   "automation",
   "screenshot",
   "scraping"
  ],
  "agentCompat": [
   "claude-code",
   "codex"
  ],
  "description": "Browser automation via Puppeteer: navigate, screenshot, click, fill forms.",
  "permissions": [
   "network_access",
   "browser_automation"
  ],
  "license": "MIT",
  "mcp": true,
  "scripts": false
 },
 {
  "name": "io.github.modelcontextprotocol/slack",
  "displayName": "MCP Slack Server",
  "type": "mcp-server",
  "version": "0.6.2",
  "category": "productivity",
  "trust": "curated",
  "keywords": [
   "slack",
   "messaging",
   "chat",
   "notifications"
  ],
  "agentCompat": [
   "claude-code",
   "codex"
  ],
  "description": "Slack integration: read channels, send messages, search conversations.",
  "permissions": [
   "slack_read",
   "slack_write"
  ],
  "license": "MIT",
  "mcp": true,
  "scripts": false
 },
 {
  "name": "io.github.community/code-review",
  "displayName": "Code Review Skill",
  "type": "skill",
  "version": "1.2.0",
  "category": "security",
  "trust": "verified",
  "keywords": [
   "code-review",
   "security",
   "bugs",
   "quality",
   "analysis"
  ],
  "agentCompat": [
   "claude-code",
   "codex"
  ],
  "description": "Systematic code review: correctness, security, style, and performance analysis with inline comments.",
  "permissions": [
   "read_files"
  ],
  "license": "MIT",
  "mcp": false,
  "scripts": false
 },
 {
  "name": "io.github.community/git-workflow",
  "displayName": "Git Workflow Skill",
  "type": "skill",
  "version": "1.0.3",
  "category": "devops",
  "trust": "verified",
  "keywords": [
   "git",
   "commits",
   "branching",
   "changelog",
   "pr",
   "conventional-commits"
  ],
  "agentCompat": [
   "claude-code",
   "codex"
  ],
  "description": "Opinionated Git workflow: conventional commits, branch naming, PR descriptions, changelog generation.",
  "permissions": [
   "read_files",
   "bash_git"
  ],
  "license": "MIT",
  "mcp": false,
  "scripts": false
 },
 {
  "name": "io.github.community/docker-ops",
  "displayName": "Docker Operations Skill",
  "type": "skill",
  "version": "1.1.0",
  "category": "devops",
  "trust": "community",
  "keywords": [
   "docker",
   "containers",
   "compose",
   "devops",
   "kubernetes"
  ],
  "agentCompat": [
   "claude-code",
   "codex"
  ],
  "description": "Docker and Docker Compose operations: build, run, inspect logs, manage containers and images.",
  "permissions": [
   "bash_docker",
   "read_files"
  ],
  "license": "MIT",
  "mcp": false,
  "scripts": true
 },
 {
  "name": "io.github.community/test-writer",
  "displayName": "Test Writer Skill",
  "type": "skill",
  "version": "2.0.1",
  "category": "testing",
  "trust": "verified",
  "keywords": [
   "testing",
   "unit-tests",
   "jest",
   "pytest",
   "vitest",
   "coverage"
  ],
  "agentCompat": [
   "claude-code",
   "codex"
  ],
  "description": "Write comprehensive unit, integration, and e2e tests. Detects framework and generates idiomatic tests.",
  "permissions": [
   "read_files",
   "write_files"
  ],
  "license": "MIT",
  "mcp": false,
  "scripts": false
 },
 {
  "name": "io.github.community/sql-helper",
  "displayName": "SQL Helper Skill",
  "type": "skill",
  "version": "1.0.0",
  "category": "databases",
  "trust": "community",
  "keywords": [
   "sql",
   "postgres",
   "mysql",
   "query",
   "optimization",
   "explain"
  ],
  "agentCompat": [
   "claude-code",
   "codex"
  ],
  "description": "Write, optimize, and explain SQL queries. Supports PostgreSQL, MySQL, SQLite, and BigQuery dialects.",
  "permissions": [
   "read_files"
  ],
  "license": "MIT",
  "mcp": false,
  "scripts": false
 },
 {
  "name": "io.github.community/debug-slash",
  "displayName": "/debug Slash Command",
  "type": "slash-command",
  "version": "1.0.0",
  "category": "productivity",
  "trust": "community",
  "keywords": [
   "debug",
   "errors",
   "tracebacks",
   "logs",
   "root-cause"
  ],
  "agentCompat": [
   "claude-code"
  ],
  "description": "Slash command: /debug — analyze errors, tracebacks, and logs with structured root-cause analysis.",
  "permissions": [
   "read_files"
  ],
  "license": "MIT",
  "mcp": false,
  "scripts": false
 },
 {
  "name": "io.github.community/security-review-slash",
  "displayName": "/security-review Slash Command",
  "type": "slash-command",
  "version": "1.0.0",
  "category": "security",
  "trust": "verified",
  "keywords": [
   "security",
   "owasp",
   "audit",
   "vulnerabilities",
   "cwe"
  ],
  "agentCompat": [
   "claude-code"
  ],
  "description": "Slash command: /security-review — OWASP Top 10 + SANS CWE security audit of changed code.",
  "permissions": [
   "read_files"
  ],
  "license": "MIT",
  "mcp": false,
  "scripts": false
 }
];
