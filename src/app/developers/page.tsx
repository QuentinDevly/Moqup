"use client";

import { useState } from "react";
import Link from "next/link";

// Code examples for different languages
const codeExamples = {
  curl: {
    listProjects: `curl -X GET "https://moqup.app/api/v1/projects" \\
  -H "Authorization: Bearer mq_your_api_key" \\
  -H "Content-Type: application/json"`,
    createProject: `curl -X POST "https://moqup.app/api/v1/projects" \\
  -H "Authorization: Bearer mq_your_api_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "Nouveau projet",
    "client_name": "Mon Client",
    "client_email": "client@example.com"
  }'`,
    createAnnotation: `curl -X POST "https://moqup.app/api/v1/files/{file_id}/annotations" \\
  -H "Authorization: Bearer mq_your_api_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "author_name": "Designer",
    "comment": "Merci de corriger cette partie",
    "x_percent": 45.5,
    "y_percent": 30.2
  }'`,
  },
  javascript: {
    listProjects: `const response = await fetch("https://moqup.app/api/v1/projects", {
  headers: {
    "Authorization": "Bearer mq_your_api_key",
    "Content-Type": "application/json"
  }
});

const { data, meta } = await response.json();
console.log(\`Found \${meta.total} projects\`);`,
    createProject: `const response = await fetch("https://moqup.app/api/v1/projects", {
  method: "POST",
  headers: {
    "Authorization": "Bearer mq_your_api_key",
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    name: "Nouveau projet",
    client_name: "Mon Client",
    client_email: "client@example.com"
  })
});

const { data: project } = await response.json();
console.log(\`Project created: \${project.id}\`);`,
    createAnnotation: `const response = await fetch(\`https://moqup.app/api/v1/files/\${fileId}/annotations\`, {
  method: "POST",
  headers: {
    "Authorization": "Bearer mq_your_api_key",
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    author_name: "Designer",
    comment: "Merci de corriger cette partie",
    x_percent: 45.5,
    y_percent: 30.2
  })
});

const { data: annotation } = await response.json();`,
  },
  python: {
    listProjects: `import requests

response = requests.get(
    "https://moqup.app/api/v1/projects",
    headers={
        "Authorization": "Bearer mq_your_api_key",
        "Content-Type": "application/json"
    }
)

data = response.json()
print(f"Found {data['meta']['total']} projects")`,
    createProject: `import requests

response = requests.post(
    "https://moqup.app/api/v1/projects",
    headers={
        "Authorization": "Bearer mq_your_api_key",
        "Content-Type": "application/json"
    },
    json={
        "name": "Nouveau projet",
        "client_name": "Mon Client",
        "client_email": "client@example.com"
    }
)

project = response.json()["data"]
print(f"Project created: {project['id']}")`,
    createAnnotation: `import requests

response = requests.post(
    f"https://moqup.app/api/v1/files/{file_id}/annotations",
    headers={
        "Authorization": "Bearer mq_your_api_key",
        "Content-Type": "application/json"
    },
    json={
        "author_name": "Designer",
        "comment": "Merci de corriger cette partie",
        "x_percent": 45.5,
        "y_percent": 30.2
    }
)`,
  },
};

const webhookExample = `const crypto = require('crypto');

function verifyWebhookSignature(payload, signature, secret) {
  const parts = signature.split(',');
  const timestamp = parts.find(p => p.startsWith('t=')).substring(2);
  const expectedSig = parts.find(p => p.startsWith('v1=')).substring(3);

  // Verify timestamp is recent (within 5 minutes)
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - parseInt(timestamp)) > 300) {
    return false;
  }

  // Compute signature
  const signedPayload = \`\${timestamp}.\${payload}\`;
  const computedSig = crypto
    .createHmac('sha256', secret)
    .update(signedPayload)
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(expectedSig),
    Buffer.from(computedSig)
  );
}

// Express.js example
app.post('/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  const signature = req.headers['x-moqup-signature'];
  const event = req.headers['x-moqup-event'];

  if (!verifyWebhookSignature(req.body.toString(), signature, process.env.WEBHOOK_SECRET)) {
    return res.status(401).send('Invalid signature');
  }

  const payload = JSON.parse(req.body);

  switch (event) {
    case 'annotation.created':
      console.log('New annotation:', payload.data.annotation);
      break;
    case 'file.status_changed':
      console.log('File status changed:', payload.data.new_status);
      break;
  }

  res.status(200).send('OK');
});`;

export default function DevelopersPage() {
  const [selectedLang, setSelectedLang] = useState<"curl" | "javascript" | "python">("javascript");
  const [activeSection, setActiveSection] = useState("introduction");

  const sections = [
    { id: "introduction", label: "Introduction" },
    { id: "authentication", label: "Authentification" },
    { id: "rate-limiting", label: "Rate Limiting" },
    { id: "projects", label: "Projets" },
    { id: "files", label: "Fichiers" },
    { id: "annotations", label: "Annotations" },
    { id: "clients", label: "Clients" },
    { id: "webhooks", label: "Webhooks" },
    { id: "errors", label: "Erreurs" },
  ];

  return (
    <div className="min-h-screen bg-bg">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-bg/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange to-orange-400 flex items-center justify-center">
                <span className="text-white font-bold text-sm">M</span>
              </div>
              <span className="text-lg font-semibold">Moqup</span>
            </Link>
            <span className="text-text-muted">/</span>
            <span className="text-text-secondary">Developers</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/settings/api" className="btn btn-secondary">
              Gerer mes cles API
            </Link>
            <Link href="/dashboard" className="btn btn-primary">
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 border-r border-border sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto p-6">
          <nav className="space-y-1">
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                onClick={() => setActiveSection(section.id)}
                className={`block px-3 py-2 rounded-lg transition-colors ${
                  activeSection === section.id
                    ? "bg-orange-muted text-orange"
                    : "text-text-secondary hover:text-text hover:bg-bg-secondary"
                }`}
              >
                {section.label}
              </a>
            ))}
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 max-w-4xl px-6 py-10">
          {/* Introduction */}
          <section id="introduction" className="mb-16">
            <h1 className="text-3xl font-bold mb-4">API REST Moqup</h1>
            <p className="text-lg text-text-secondary mb-6">
              L&apos;API REST Moqup vous permet d&apos;integrer les fonctionnalites de Moqup dans vos applications.
              Gerez vos projets, fichiers et annotations de maniere programmatique.
            </p>
            <div className="card p-5 bg-blue-500/5 border-blue-500/20">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#3b82f6" strokeWidth="1.5">
                    <circle cx="8" cy="8" r="6" />
                    <path d="M8 5v3M8 10h.01" strokeLinecap="round" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-medium mb-1">Base URL</h3>
                  <code className="text-sm bg-bg-secondary px-2 py-1 rounded">https://moqup.app/api/v1</code>
                </div>
              </div>
            </div>
          </section>

          {/* Authentication */}
          <section id="authentication" className="mb-16">
            <h2 className="text-2xl font-bold mb-4">Authentification</h2>
            <p className="text-text-secondary mb-6">
              Toutes les requetes API doivent inclure une cle API valide. Vous pouvez generer des cles API
              depuis les <Link href="/settings/api" className="text-orange hover:underline">parametres</Link>.
            </p>

            <h3 className="text-lg font-semibold mb-3">En-tetes d&apos;authentification</h3>
            <p className="text-text-secondary mb-4">
              Utilisez l&apos;en-tete <code className="bg-bg-secondary px-1.5 py-0.5 rounded text-sm">Authorization</code> avec
              le scheme Bearer :
            </p>
            <div className="card p-4 bg-bg-secondary font-mono text-sm mb-6">
              Authorization: Bearer mq_your_api_key
            </div>

            <p className="text-text-secondary mb-4">
              Ou l&apos;en-tete <code className="bg-bg-secondary px-1.5 py-0.5 rounded text-sm">X-API-Key</code> :
            </p>
            <div className="card p-4 bg-bg-secondary font-mono text-sm mb-6">
              X-API-Key: mq_your_api_key
            </div>

            <h3 className="text-lg font-semibold mb-3">Permissions</h3>
            <div className="space-y-3">
              <div className="card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="badge badge-muted">read</span>
                  <span className="font-medium">Lecture</span>
                </div>
                <p className="text-sm text-text-secondary">
                  Lecture des projets, fichiers et annotations (GET)
                </p>
              </div>
              <div className="card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="badge badge-orange">write</span>
                  <span className="font-medium">Ecriture</span>
                </div>
                <p className="text-sm text-text-secondary">
                  Creation et modification (POST, PATCH)
                </p>
              </div>
              <div className="card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="badge badge-success">admin</span>
                  <span className="font-medium">Admin</span>
                </div>
                <p className="text-sm text-text-secondary">
                  Acces complet incluant la suppression (DELETE)
                </p>
              </div>
            </div>
          </section>

          {/* Rate Limiting */}
          <section id="rate-limiting" className="mb-16">
            <h2 className="text-2xl font-bold mb-4">Rate Limiting</h2>
            <p className="text-text-secondary mb-6">
              L&apos;API applique des limites de requetes par minute selon votre plan.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4">Plan</th>
                    <th className="text-left py-3 px-4">Limite</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-border">
                    <td className="py-3 px-4">Free</td>
                    <td className="py-3 px-4">60 req/min</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="py-3 px-4">Solo</td>
                    <td className="py-3 px-4">300 req/min</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="py-3 px-4">Team</td>
                    <td className="py-3 px-4">1000 req/min</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3 className="text-lg font-semibold mt-6 mb-3">Headers de reponse</h3>
            <div className="space-y-2 text-sm">
              <div className="flex gap-4">
                <code className="bg-bg-secondary px-2 py-1 rounded">X-RateLimit-Limit</code>
                <span className="text-text-secondary">Limite totale par fenetre</span>
              </div>
              <div className="flex gap-4">
                <code className="bg-bg-secondary px-2 py-1 rounded">X-RateLimit-Remaining</code>
                <span className="text-text-secondary">Requetes restantes</span>
              </div>
              <div className="flex gap-4">
                <code className="bg-bg-secondary px-2 py-1 rounded">X-RateLimit-Reset</code>
                <span className="text-text-secondary">Timestamp de reset (Unix)</span>
              </div>
              <div className="flex gap-4">
                <code className="bg-bg-secondary px-2 py-1 rounded">Retry-After</code>
                <span className="text-text-secondary">Secondes avant retry (si 429)</span>
              </div>
            </div>
          </section>

          {/* Projects */}
          <section id="projects" className="mb-16">
            <h2 className="text-2xl font-bold mb-4">Projets</h2>

            {/* Language selector */}
            <div className="flex gap-2 mb-4">
              {(["curl", "javascript", "python"] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setSelectedLang(lang)}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    selectedLang === lang
                      ? "bg-orange text-white"
                      : "bg-bg-secondary text-text-secondary hover:text-text"
                  }`}
                >
                  {lang === "curl" ? "cURL" : lang === "javascript" ? "JavaScript" : "Python"}
                </button>
              ))}
            </div>

            <h3 className="text-lg font-semibold mb-3">Lister les projets</h3>
            <div className="card mb-4">
              <div className="p-3 border-b border-border flex items-center gap-2">
                <span className="badge badge-success">GET</span>
                <code className="text-sm">/projects</code>
              </div>
              <pre className="p-4 overflow-x-auto text-sm">
                <code>{codeExamples[selectedLang].listProjects}</code>
              </pre>
            </div>

            <h4 className="font-medium mb-2">Parametres de requete</h4>
            <div className="overflow-x-auto mb-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 px-3">Param</th>
                    <th className="text-left py-2 px-3">Type</th>
                    <th className="text-left py-2 px-3">Description</th>
                  </tr>
                </thead>
                <tbody className="text-text-secondary">
                  <tr className="border-b border-border">
                    <td className="py-2 px-3"><code>page</code></td>
                    <td className="py-2 px-3">number</td>
                    <td className="py-2 px-3">Page (defaut: 1)</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="py-2 px-3"><code>per_page</code></td>
                    <td className="py-2 px-3">number</td>
                    <td className="py-2 px-3">Resultats par page (max: 100)</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="py-2 px-3"><code>status</code></td>
                    <td className="py-2 px-3">string</td>
                    <td className="py-2 px-3">Filtrer par statut (active, archived)</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="py-2 px-3"><code>client_id</code></td>
                    <td className="py-2 px-3">uuid</td>
                    <td className="py-2 px-3">Filtrer par client</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="py-2 px-3"><code>search</code></td>
                    <td className="py-2 px-3">string</td>
                    <td className="py-2 px-3">Recherche par nom</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3 className="text-lg font-semibold mb-3">Creer un projet</h3>
            <div className="card mb-6">
              <div className="p-3 border-b border-border flex items-center gap-2">
                <span className="badge badge-orange">POST</span>
                <code className="text-sm">/projects</code>
              </div>
              <pre className="p-4 overflow-x-auto text-sm">
                <code>{codeExamples[selectedLang].createProject}</code>
              </pre>
            </div>

            <h3 className="text-lg font-semibold mb-3">Autres endpoints</h3>
            <div className="space-y-2 text-sm">
              <div className="card p-3 flex items-center gap-3">
                <span className="badge badge-success">GET</span>
                <code>/projects/{"{id}"}</code>
                <span className="text-text-muted ml-auto">Obtenir un projet</span>
              </div>
              <div className="card p-3 flex items-center gap-3">
                <span className="badge badge-blue-500">PATCH</span>
                <code>/projects/{"{id}"}</code>
                <span className="text-text-muted ml-auto">Modifier un projet</span>
              </div>
              <div className="card p-3 flex items-center gap-3">
                <span className="badge badge-error">DELETE</span>
                <code>/projects/{"{id}"}</code>
                <span className="text-text-muted ml-auto">Supprimer un projet</span>
              </div>
            </div>
          </section>

          {/* Files */}
          <section id="files" className="mb-16">
            <h2 className="text-2xl font-bold mb-4">Fichiers</h2>

            <div className="space-y-2 text-sm">
              <div className="card p-3 flex items-center gap-3">
                <span className="badge badge-success">GET</span>
                <code>/projects/{"{project_id}"}/files</code>
                <span className="text-text-muted ml-auto">Lister les fichiers d&apos;un projet</span>
              </div>
              <div className="card p-3 flex items-center gap-3">
                <span className="badge badge-orange">POST</span>
                <code>/projects/{"{project_id}"}/files</code>
                <span className="text-text-muted ml-auto">Creer un fichier</span>
              </div>
              <div className="card p-3 flex items-center gap-3">
                <span className="badge badge-success">GET</span>
                <code>/files/{"{id}"}</code>
                <span className="text-text-muted ml-auto">Obtenir un fichier</span>
              </div>
              <div className="card p-3 flex items-center gap-3">
                <span className="badge badge-blue-500">PATCH</span>
                <code>/files/{"{id}"}</code>
                <span className="text-text-muted ml-auto">Modifier un fichier</span>
              </div>
              <div className="card p-3 flex items-center gap-3">
                <span className="badge badge-error">DELETE</span>
                <code>/files/{"{id}"}</code>
                <span className="text-text-muted ml-auto">Supprimer un fichier</span>
              </div>
            </div>

            <h4 className="font-medium mt-6 mb-2">Corps de requete (POST/PATCH)</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 px-3">Champ</th>
                    <th className="text-left py-2 px-3">Type</th>
                    <th className="text-left py-2 px-3">Description</th>
                  </tr>
                </thead>
                <tbody className="text-text-secondary">
                  <tr className="border-b border-border">
                    <td className="py-2 px-3"><code>title</code></td>
                    <td className="py-2 px-3">string</td>
                    <td className="py-2 px-3">Titre du fichier</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="py-2 px-3"><code>type</code></td>
                    <td className="py-2 px-3">string</td>
                    <td className="py-2 px-3">image, video, ou pdf</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="py-2 px-3"><code>url</code></td>
                    <td className="py-2 px-3">string</td>
                    <td className="py-2 px-3">URL du fichier</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="py-2 px-3"><code>status</code></td>
                    <td className="py-2 px-3">string</td>
                    <td className="py-2 px-3">draft, review, approved, rejected</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Annotations */}
          <section id="annotations" className="mb-16">
            <h2 className="text-2xl font-bold mb-4">Annotations</h2>

            <h3 className="text-lg font-semibold mb-3">Creer une annotation</h3>
            <div className="card mb-6">
              <div className="p-3 border-b border-border flex items-center gap-2">
                <span className="badge badge-orange">POST</span>
                <code className="text-sm">/files/{"{file_id}"}/annotations</code>
              </div>
              <pre className="p-4 overflow-x-auto text-sm">
                <code>{codeExamples[selectedLang].createAnnotation}</code>
              </pre>
            </div>

            <div className="space-y-2 text-sm">
              <div className="card p-3 flex items-center gap-3">
                <span className="badge badge-success">GET</span>
                <code>/files/{"{file_id}"}/annotations</code>
                <span className="text-text-muted ml-auto">Lister les annotations</span>
              </div>
              <div className="card p-3 flex items-center gap-3">
                <span className="badge badge-success">GET</span>
                <code>/annotations/{"{id}"}</code>
                <span className="text-text-muted ml-auto">Obtenir une annotation</span>
              </div>
              <div className="card p-3 flex items-center gap-3">
                <span className="badge badge-blue-500">PATCH</span>
                <code>/annotations/{"{id}"}</code>
                <span className="text-text-muted ml-auto">Modifier/resoudre</span>
              </div>
              <div className="card p-3 flex items-center gap-3">
                <span className="badge badge-error">DELETE</span>
                <code>/annotations/{"{id}"}</code>
                <span className="text-text-muted ml-auto">Supprimer</span>
              </div>
            </div>
          </section>

          {/* Clients */}
          <section id="clients" className="mb-16">
            <h2 className="text-2xl font-bold mb-4">Clients</h2>

            <div className="space-y-2 text-sm">
              <div className="card p-3 flex items-center gap-3">
                <span className="badge badge-success">GET</span>
                <code>/clients</code>
                <span className="text-text-muted ml-auto">Lister les clients</span>
              </div>
              <div className="card p-3 flex items-center gap-3">
                <span className="badge badge-orange">POST</span>
                <code>/clients</code>
                <span className="text-text-muted ml-auto">Creer un client</span>
              </div>
              <div className="card p-3 flex items-center gap-3">
                <span className="badge badge-success">GET</span>
                <code>/clients/{"{id}"}</code>
                <span className="text-text-muted ml-auto">Obtenir un client</span>
              </div>
              <div className="card p-3 flex items-center gap-3">
                <span className="badge badge-blue-500">PATCH</span>
                <code>/clients/{"{id}"}</code>
                <span className="text-text-muted ml-auto">Modifier un client</span>
              </div>
              <div className="card p-3 flex items-center gap-3">
                <span className="badge badge-error">DELETE</span>
                <code>/clients/{"{id}"}</code>
                <span className="text-text-muted ml-auto">Supprimer un client</span>
              </div>
            </div>
          </section>

          {/* Webhooks */}
          <section id="webhooks" className="mb-16">
            <h2 className="text-2xl font-bold mb-4">Webhooks</h2>
            <p className="text-text-secondary mb-6">
              Les webhooks vous permettent de recevoir des notifications en temps reel lorsque des evenements
              se produisent dans votre espace Moqup.
            </p>

            <h3 className="text-lg font-semibold mb-3">Evenements disponibles</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-6">
              {[
                { event: "project.created", label: "Projet cree" },
                { event: "project.updated", label: "Projet modifie" },
                { event: "project.deleted", label: "Projet supprime" },
                { event: "file.uploaded", label: "Fichier uploade" },
                { event: "file.status_changed", label: "Statut modifie" },
                { event: "file.deleted", label: "Fichier supprime" },
                { event: "annotation.created", label: "Annotation ajoutee" },
                { event: "annotation.resolved", label: "Annotation resolue" },
                { event: "client.created", label: "Client cree" },
              ].map((item) => (
                <div key={item.event} className="card p-3 flex items-center gap-3">
                  <code className="text-sm bg-bg-secondary px-2 py-0.5 rounded">{item.event}</code>
                  <span className="text-text-muted text-sm">{item.label}</span>
                </div>
              ))}
            </div>

            <h3 className="text-lg font-semibold mb-3">Format du payload</h3>
            <div className="card p-4 bg-bg-secondary font-mono text-sm mb-6 overflow-x-auto">
              <pre>{`{
  "id": "evt_abc123",
  "event": "annotation.created",
  "created_at": "2024-01-15T10:30:00Z",
  "workspace_id": "ws_xyz789",
  "data": {
    "annotation": { ... },
    "file": { "id": "...", "title": "..." },
    "project": { "id": "...", "name": "..." }
  }
}`}</pre>
            </div>

            <h3 className="text-lg font-semibold mb-3">Headers de requete</h3>
            <div className="space-y-2 text-sm mb-6">
              <div className="flex gap-4">
                <code className="bg-bg-secondary px-2 py-1 rounded">X-Moqup-Signature</code>
                <span className="text-text-secondary">Signature HMAC-SHA256</span>
              </div>
              <div className="flex gap-4">
                <code className="bg-bg-secondary px-2 py-1 rounded">X-Moqup-Timestamp</code>
                <span className="text-text-secondary">Timestamp Unix</span>
              </div>
              <div className="flex gap-4">
                <code className="bg-bg-secondary px-2 py-1 rounded">X-Moqup-Event</code>
                <span className="text-text-secondary">Type d&apos;evenement</span>
              </div>
              <div className="flex gap-4">
                <code className="bg-bg-secondary px-2 py-1 rounded">X-Moqup-Delivery</code>
                <span className="text-text-secondary">ID unique de livraison</span>
              </div>
            </div>

            <h3 className="text-lg font-semibold mb-3">Verification de la signature</h3>
            <div className="card mb-6">
              <div className="p-3 border-b border-border">
                <span className="text-sm text-text-secondary">Node.js / Express</span>
              </div>
              <pre className="p-4 overflow-x-auto text-sm">
                <code>{webhookExample}</code>
              </pre>
            </div>

            <div className="card p-5 bg-orange-muted border-orange/20">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-orange/10 flex items-center justify-center shrink-0">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="var(--orange)" strokeWidth="1.5">
                    <path d="M8 5v3M8 10h.01M6.86 2.18L1.21 11.95c-.56.97.14 2.18 1.26 2.18h11.06c1.12 0 1.82-1.21 1.26-2.18L9.14 2.18c-.56-.97-1.96-.97-2.52 0z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-medium mb-1">Important</h4>
                  <p className="text-sm text-text-secondary">
                    Verifiez toujours la signature avant de traiter un webhook.
                    Repondez avec un statut 2xx dans les 30 secondes.
                    En cas d&apos;echec, nous reessayons 3 fois avec backoff exponentiel.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Errors */}
          <section id="errors" className="mb-16">
            <h2 className="text-2xl font-bold mb-4">Erreurs</h2>
            <p className="text-text-secondary mb-6">
              L&apos;API utilise les codes HTTP standards et retourne des erreurs au format JSON.
            </p>

            <h3 className="text-lg font-semibold mb-3">Format des erreurs</h3>
            <div className="card p-4 bg-bg-secondary font-mono text-sm mb-6 overflow-x-auto">
              <pre>{`{
  "error": {
    "message": "Project not found",
    "code": 404,
    "details": "..."
  }
}`}</pre>
            </div>

            <h3 className="text-lg font-semibold mb-3">Codes d&apos;erreur</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 px-3">Code</th>
                    <th className="text-left py-2 px-3">Description</th>
                  </tr>
                </thead>
                <tbody className="text-text-secondary">
                  <tr className="border-b border-border">
                    <td className="py-2 px-3"><code>400</code></td>
                    <td className="py-2 px-3">Requete invalide</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="py-2 px-3"><code>401</code></td>
                    <td className="py-2 px-3">Authentification requise ou invalide</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="py-2 px-3"><code>403</code></td>
                    <td className="py-2 px-3">Permissions insuffisantes</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="py-2 px-3"><code>404</code></td>
                    <td className="py-2 px-3">Ressource non trouvee</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="py-2 px-3"><code>429</code></td>
                    <td className="py-2 px-3">Rate limit depasse</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="py-2 px-3"><code>500</code></td>
                    <td className="py-2 px-3">Erreur serveur</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Footer */}
          <div className="mt-16 pt-8 border-t border-border">
            <p className="text-text-muted text-sm text-center">
              Des questions ? Contactez-nous a{" "}
              <a href="mailto:api@moqup.app" className="text-orange hover:underline">
                api@moqup.app
              </a>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
