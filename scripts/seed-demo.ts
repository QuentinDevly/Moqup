/**
 * Script de seed pour creer un compte demo avec des donnees realistes
 *
 * Usage: npx tsx scripts/seed-demo.ts
 *
 * Ce script cree:
 * - Un utilisateur demo (demo@moqup.io / demo123)
 * - Un workspace "Studio Creatif Demo" avec plan team
 * - 6 clients avec des profils varies
 * - 12-15 projets avec statuts varies
 * - Des fichiers avec images placeholder
 * - Des annotations realistes en francais
 * - Des replies (conversations)
 * - Un historique d'activites sur 30 jours
 * - Des analytics (page_views et analytics_daily)
 * - Des membres d'equipe fictifs
 */

import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env.local
config({ path: resolve(process.cwd(), '.env.local') });

import { createClient } from '@supabase/supabase-js';

// Configuration
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://kzlgqfonptytikxvnuze.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_SERVICE_KEY) {
  console.error('❌ SUPABASE_SERVICE_ROLE_KEY est requis dans les variables d\'environnement');
  console.error('   Ajoutez-le dans .env.local ou exportez-le avant d\'executer le script');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Credentials demo
const DEMO_EMAIL = 'demo@moqup.io';
const DEMO_PASSWORD = 'demo123';

// Types
interface Client {
  id?: string;
  workspace_id: string;
  name: string;
  email: string;
}

interface Project {
  id?: string;
  workspace_id: string;
  client_id: string;
  name: string;
  status: 'active' | 'archived';
  created_at: string;
}

interface File {
  id?: string;
  project_id: string;
  title: string;
  type: 'image' | 'video' | 'pdf';
  url: string;
  thumbnail_url?: string;
  status: 'draft' | 'review' | 'approved' | 'rejected';
  duration?: number;
  page_count?: number;
  created_at: string;
}

interface Annotation {
  id?: string;
  file_id: string;
  user_id?: string;
  author_name: string;
  x_percent: number;
  y_percent: number;
  timestamp?: number;
  page_number?: number;
  comment: string;
  resolved: boolean;
  created_at: string;
}

// Donnees de base
const CLIENTS_DATA = [
  { name: 'TechStartup Pro', email: 'contact@techstartup.io' },
  { name: 'Restaurant Le Gourmet', email: 'direction@legourmet.fr' },
  { name: 'Boutique Mode Elegance', email: 'achat@mode-elegance.com' },
  { name: 'Cabinet Avocat Dupont', email: 'cabinet@dupont-avocats.fr' },
  { name: 'Agence Voyage Horizon', email: 'reservations@voyage-horizon.com' },
  { name: 'Association Sport Sante', email: 'contact@sport-sante.org' }
];

const PROJECTS_DATA = [
  // TechStartup Pro
  { clientIndex: 0, name: 'Refonte site web vitrine', status: 'active' as const, daysAgo: 5 },
  { clientIndex: 0, name: 'Application mobile MVP', status: 'active' as const, daysAgo: 45 },
  { clientIndex: 0, name: 'Identite visuelle', status: 'archived' as const, daysAgo: 90 },

  // Restaurant Le Gourmet
  { clientIndex: 1, name: 'Nouveau menu digital', status: 'active' as const, daysAgo: 12 },
  { clientIndex: 1, name: 'Video promotion restaurant', status: 'active' as const, daysAgo: 30 },

  // Boutique Mode Elegance
  { clientIndex: 2, name: 'Refonte e-commerce', status: 'active' as const, daysAgo: 8 },
  { clientIndex: 2, name: 'Lookbook collection ete', status: 'active' as const, daysAgo: 20 },
  { clientIndex: 2, name: 'Cartes de visite', status: 'archived' as const, daysAgo: 60 },

  // Cabinet Avocat Dupont
  { clientIndex: 3, name: 'Site web cabinet', status: 'active' as const, daysAgo: 15 },
  { clientIndex: 3, name: 'Plaquette commerciale', status: 'active' as const, daysAgo: 25 },

  // Agence Voyage Horizon
  { clientIndex: 4, name: 'Brochures destinations', status: 'active' as const, daysAgo: 10 },
  { clientIndex: 4, name: 'Site de reservation', status: 'active' as const, daysAgo: 40 },
  { clientIndex: 4, name: 'Newsletter templates', status: 'archived' as const, daysAgo: 75 },

  // Association Sport Sante
  { clientIndex: 5, name: 'Flyers evenement annuel', status: 'active' as const, daysAgo: 3 },
  { clientIndex: 5, name: 'Logo association', status: 'archived' as const, daysAgo: 85 }
];

const FILES_DATA = [
  // Refonte site web vitrine (TechStartup)
  { projectIndex: 0, title: 'Homepage - Version 1', type: 'image' as const, status: 'review' as const },
  { projectIndex: 0, title: 'Page Services', type: 'image' as const, status: 'approved' as const },
  { projectIndex: 0, title: 'Page Contact', type: 'image' as const, status: 'draft' as const },

  // Application mobile MVP
  { projectIndex: 1, title: 'Ecran connexion', type: 'image' as const, status: 'approved' as const },
  { projectIndex: 1, title: 'Dashboard utilisateur', type: 'image' as const, status: 'review' as const },
  { projectIndex: 1, title: 'Prototype interactions', type: 'video' as const, status: 'review' as const, duration: 45 },

  // Identite visuelle
  { projectIndex: 2, title: 'Logo final', type: 'image' as const, status: 'approved' as const },
  { projectIndex: 2, title: 'Charte graphique', type: 'pdf' as const, status: 'approved' as const, pageCount: 12 },

  // Nouveau menu digital
  { projectIndex: 3, title: 'Menu entrees', type: 'image' as const, status: 'review' as const },
  { projectIndex: 3, title: 'Menu plats', type: 'image' as const, status: 'review' as const },
  { projectIndex: 3, title: 'Menu desserts', type: 'image' as const, status: 'approved' as const },

  // Video promotion restaurant
  { projectIndex: 4, title: 'Teaser 30s', type: 'video' as const, status: 'review' as const, duration: 30 },
  { projectIndex: 4, title: 'Version longue 2min', type: 'video' as const, status: 'draft' as const, duration: 120 },

  // Refonte e-commerce
  { projectIndex: 5, title: 'Homepage boutique', type: 'image' as const, status: 'approved' as const },
  { projectIndex: 5, title: 'Page produit', type: 'image' as const, status: 'review' as const },
  { projectIndex: 5, title: 'Panier et checkout', type: 'image' as const, status: 'draft' as const },

  // Lookbook
  { projectIndex: 6, title: 'Cover lookbook', type: 'image' as const, status: 'approved' as const },
  { projectIndex: 6, title: 'Lookbook complet', type: 'pdf' as const, status: 'review' as const, pageCount: 24 },

  // Site cabinet avocat
  { projectIndex: 8, title: 'Page accueil', type: 'image' as const, status: 'review' as const },
  { projectIndex: 8, title: 'Page expertise', type: 'image' as const, status: 'draft' as const },

  // Plaquette commerciale
  { projectIndex: 9, title: 'Plaquette recto', type: 'image' as const, status: 'approved' as const },
  { projectIndex: 9, title: 'Plaquette verso', type: 'image' as const, status: 'approved' as const },

  // Brochures destinations
  { projectIndex: 10, title: 'Brochure Grece', type: 'pdf' as const, status: 'review' as const, pageCount: 8 },
  { projectIndex: 10, title: 'Brochure Italie', type: 'pdf' as const, status: 'approved' as const, pageCount: 8 },
  { projectIndex: 10, title: 'Brochure Espagne', type: 'image' as const, status: 'draft' as const },

  // Site de reservation
  { projectIndex: 11, title: 'Homepage voyage', type: 'image' as const, status: 'approved' as const },
  { projectIndex: 11, title: 'Page recherche', type: 'image' as const, status: 'review' as const },

  // Flyers evenement
  { projectIndex: 13, title: 'Flyer A5 recto', type: 'image' as const, status: 'review' as const },
  { projectIndex: 13, title: 'Flyer A5 verso', type: 'image' as const, status: 'draft' as const },
  { projectIndex: 13, title: 'Affiche A3', type: 'image' as const, status: 'review' as const }
];

const ANNOTATION_COMMENTS = [
  "Le logo est trop petit ici",
  "J'adore cette couleur !",
  "Peut-on centrer ce texte ?",
  "La typo ne correspond pas a la charte",
  "Super travail sur cette partie",
  "Il faudrait ajouter plus de contraste",
  "Le bouton n'est pas assez visible",
  "Pouvez-vous agrandir l'image ?",
  "Cette section est parfaite",
  "Je prefere la version precedente",
  "L'espacement est trop important",
  "Excellente mise en page !",
  "Le texte est difficile a lire",
  "Peut-on changer la couleur de fond ?",
  "Il manque notre numero de telephone",
  "Tres bonne proposition",
  "A valider avec l'equipe marketing",
  "Le CTA doit etre plus visible",
  "J'aime beaucoup cette disposition",
  "Attention aux fautes d'orthographe"
];

const REPLY_COMMENTS = [
  "C'est note, je fais la modification.",
  "Je vais proposer une alternative.",
  "Bien recu, je m'en occupe.",
  "Pouvez-vous preciser ce que vous souhaitez ?",
  "Voila, j'ai fait les ajustements demandes.",
  "Je comprends, je revois ca.",
  "OK, je prepare une nouvelle version.",
  "Merci pour le retour !",
  "Je vais voir ce que je peux faire.",
  "D'accord, modification en cours."
];

const AUTHOR_NAMES = [
  'Demo User',
  'Marie Martin',
  'Pierre Dubois',
  'Sophie Laurent',
  'Thomas Bernard',
  'Julie Petit'
];

const TEAM_MEMBERS = [
  { email: 'marie@studio-demo.fr', name: 'Marie Martin', role: 'admin' as const },
  { email: 'pierre@studio-demo.fr', name: 'Pierre Dubois', role: 'editor' as const },
  { email: 'sophie@studio-demo.fr', name: 'Sophie Laurent', role: 'viewer' as const }
];

// Helpers
function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFromArray<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

function getImageUrl(index: number, width = 1200, height = 800): string {
  // Utilise picsum.photos pour des images variees
  return `https://picsum.photos/seed/moqup${index}/${width}/${height}`;
}

function getVideoUrl(): string {
  // URL video de test
  return 'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
}

function getPdfUrl(): string {
  // URL PDF de test
  return 'https://www.w3.org/WAI/WCAG21/Techniques/pdf/img/table-word.pdf';
}

function hashIp(seed: number): string {
  return `hash_${seed.toString(36)}_${Math.random().toString(36).substring(7)}`;
}

// Main seeding functions
async function cleanupDemo() {
  console.log('🧹 Nettoyage des donnees demo existantes...');

  // Trouver l'utilisateur demo
  const { data: users } = await supabase.auth.admin.listUsers();
  const demoUser = users?.users?.find(u => u.email === DEMO_EMAIL);

  if (demoUser) {
    // Supprimer le workspace (cascade delete tout le reste)
    const { error: workspaceError } = await supabase
      .from('workspaces')
      .delete()
      .eq('user_id', demoUser.id);

    if (workspaceError) {
      console.log('   Note: Pas de workspace existant ou erreur:', workspaceError.message);
    }

    // Supprimer l'utilisateur
    const { error: userError } = await supabase.auth.admin.deleteUser(demoUser.id);
    if (userError) {
      console.log('   Note: Erreur suppression user:', userError.message);
    } else {
      console.log('   ✓ Utilisateur demo supprime');
    }
  } else {
    console.log('   Aucun utilisateur demo existant');
  }
}

async function createDemoUser(): Promise<string> {
  console.log('\n👤 Creation de l\'utilisateur demo...');

  const { data, error } = await supabase.auth.admin.createUser({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: {
      full_name: 'Demo User'
    }
  });

  if (error) {
    throw new Error(`Erreur creation user: ${error.message}`);
  }

  console.log(`   ✓ Utilisateur cree: ${DEMO_EMAIL}`);
  return data.user.id;
}

async function createWorkspace(userId: string): Promise<string> {
  console.log('\n🏢 Creation du workspace...');

  const { data, error } = await supabase
    .from('workspaces')
    .insert({
      user_id: userId,
      name: 'Studio Creatif Demo',
      subdomain: 'demo',
      plan: 'team',
      brand_color: '#6366f1'
    })
    .select('id')
    .single();

  if (error) {
    throw new Error(`Erreur creation workspace: ${error.message}`);
  }

  console.log(`   ✓ Workspace cree: Studio Creatif Demo (plan team)`);
  return data.id;
}

async function createClients(workspaceId: string): Promise<Client[]> {
  console.log('\n👥 Creation des clients...');

  const clients: Omit<Client, 'id'>[] = CLIENTS_DATA.map(c => ({
    workspace_id: workspaceId,
    name: c.name,
    email: c.email
  }));

  const { data, error } = await supabase
    .from('clients')
    .insert(clients)
    .select();

  if (error) {
    throw new Error(`Erreur creation clients: ${error.message}`);
  }

  data.forEach(c => console.log(`   ✓ ${c.name}`));
  return data;
}

async function createProjects(workspaceId: string, clients: Client[]): Promise<Project[]> {
  console.log('\n📁 Creation des projets...');

  const projects: Omit<Project, 'id'>[] = PROJECTS_DATA.map(p => ({
    workspace_id: workspaceId,
    client_id: clients[p.clientIndex].id!,
    name: p.name,
    status: p.status,
    created_at: daysAgo(p.daysAgo)
  }));

  const { data, error } = await supabase
    .from('projects')
    .insert(projects)
    .select();

  if (error) {
    throw new Error(`Erreur creation projets: ${error.message}`);
  }

  console.log(`   ✓ ${data.length} projets crees`);
  return data;
}

async function createFiles(projects: Project[]): Promise<File[]> {
  console.log('\n📄 Creation des fichiers...');

  let imageIndex = 0;
  const files: Omit<File, 'id'>[] = FILES_DATA.map((f, idx) => {
    let url: string;
    let thumbnailUrl: string | undefined;

    if (f.type === 'image') {
      url = getImageUrl(imageIndex++);
      thumbnailUrl = getImageUrl(imageIndex - 1, 400, 300);
    } else if (f.type === 'video') {
      url = getVideoUrl();
      thumbnailUrl = getImageUrl(imageIndex++, 400, 300);
    } else {
      url = getPdfUrl();
      thumbnailUrl = getImageUrl(imageIndex++, 400, 300);
    }

    return {
      project_id: projects[f.projectIndex].id!,
      title: f.title,
      type: f.type,
      url,
      thumbnail_url: thumbnailUrl,
      status: f.status,
      duration: f.duration,
      created_at: daysAgo(randomBetween(1, 30))
    };
  });

  const { data, error } = await supabase
    .from('files')
    .insert(files)
    .select();

  if (error) {
    throw new Error(`Erreur creation fichiers: ${error.message}`);
  }

  console.log(`   ✓ ${data.length} fichiers crees`);
  return data;
}

async function createAnnotations(files: File[], userId: string): Promise<Annotation[]> {
  console.log('\n💬 Creation des annotations...');

  const annotations: Omit<Annotation, 'id'>[] = [];

  for (const file of files) {
    const numAnnotations = randomBetween(2, 5);

    for (let i = 0; i < numAnnotations; i++) {
      const annotation: Omit<Annotation, 'id'> = {
        file_id: file.id!,
        user_id: Math.random() > 0.5 ? userId : undefined,
        author_name: randomFromArray(AUTHOR_NAMES),
        x_percent: randomBetween(10, 90),
        y_percent: randomBetween(10, 90),
        comment: randomFromArray(ANNOTATION_COMMENTS),
        resolved: Math.random() > 0.7,
        created_at: daysAgo(randomBetween(0, 20))
      };

      // Pour les videos, ajouter un timestamp
      if (file.type === 'video' && file.duration) {
        annotation.timestamp = randomBetween(1, file.duration);
      }

      // Pour les PDFs, ajouter un numero de page (pages 1-5)
      if (file.type === 'pdf') {
        annotation.page_number = randomBetween(1, 5);
      }

      annotations.push(annotation);
    }
  }

  const { data, error } = await supabase
    .from('annotations')
    .insert(annotations)
    .select();

  if (error) {
    throw new Error(`Erreur creation annotations: ${error.message}`);
  }

  console.log(`   ✓ ${data.length} annotations creees`);
  return data;
}

async function createReplies(annotations: Annotation[]): Promise<void> {
  console.log('\n💭 Creation des replies...');

  const replies: Array<{
    annotation_id: string;
    content: string;
    author_name: string;
    author_email?: string;
    created_at: string;
  }> = [];

  // Ajouter des replies sur environ 40% des annotations
  for (const annotation of annotations) {
    if (Math.random() > 0.6) {
      const numReplies = randomBetween(1, 3);

      for (let i = 0; i < numReplies; i++) {
        const authorName = randomFromArray(AUTHOR_NAMES);
        replies.push({
          annotation_id: annotation.id!,
          content: randomFromArray(REPLY_COMMENTS),
          author_name: authorName,
          author_email: authorName === 'Demo User' ? DEMO_EMAIL : `${authorName.toLowerCase().replace(' ', '.')}@example.com`,
          created_at: daysAgo(randomBetween(0, 10))
        });
      }
    }
  }

  if (replies.length > 0) {
    const { error } = await supabase
      .from('annotation_replies')
      .insert(replies);

    if (error) {
      throw new Error(`Erreur creation replies: ${error.message}`);
    }
  }

  console.log(`   ✓ ${replies.length} replies creees`);
}

async function createActivities(workspaceId: string, projects: Project[], files: File[]): Promise<void> {
  console.log('\n📊 Creation de l\'historique d\'activites...');

  const activities: Array<{
    workspace_id: string;
    project_id: string;
    file_id?: string;
    type: string;
    actor_name: string;
    actor_email?: string;
    metadata: Record<string, unknown>;
    created_at: string;
  }> = [];

  const activityTypes = [
    'project_created',
    'file_uploaded',
    'annotation_added',
    'annotation_replied',
    'annotation_status_changed',
    'client_viewed'
  ];

  // Generer des activites sur les 30 derniers jours
  for (let day = 0; day < 30; day++) {
    const numActivities = randomBetween(3, 8);

    for (let i = 0; i < numActivities; i++) {
      const project = randomFromArray(projects);
      const file = files.find(f => f.project_id === project.id);
      const activityType = randomFromArray(activityTypes);
      const authorName = randomFromArray(AUTHOR_NAMES);

      activities.push({
        workspace_id: workspaceId,
        project_id: project.id!,
        file_id: file?.id,
        type: activityType,
        actor_name: authorName,
        actor_email: authorName === 'Demo User' ? DEMO_EMAIL : undefined,
        metadata: {},
        created_at: daysAgo(day + Math.random())
      });
    }
  }

  const { error } = await supabase
    .from('activities')
    .insert(activities);

  if (error) {
    throw new Error(`Erreur creation activites: ${error.message}`);
  }

  console.log(`   ✓ ${activities.length} activites creees`);
}

async function createPageViews(workspaceId: string, projects: Project[], files: File[]): Promise<void> {
  console.log('\n👁️ Creation des page views...');

  const pageViews: Array<{
    workspace_id: string;
    project_id: string;
    file_id?: string;
    viewer_ip_hash: string;
    user_agent: string;
    country: string;
    referrer?: string;
    created_at: string;
  }> = [];

  const userAgents = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15',
    'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36'
  ];

  const countries = ['FR', 'FR', 'FR', 'BE', 'CH', 'CA', 'US'];
  const referrers = ['https://google.com', 'https://linkedin.com', undefined, undefined];

  // Generer des page views sur les 30 derniers jours
  for (let day = 0; day < 30; day++) {
    const numViews = randomBetween(10, 50);

    for (let i = 0; i < numViews; i++) {
      const project = randomFromArray(projects);
      const file = files.find(f => f.project_id === project.id);

      pageViews.push({
        workspace_id: workspaceId,
        project_id: project.id!,
        file_id: Math.random() > 0.3 ? file?.id : undefined,
        viewer_ip_hash: hashIp(day * 100 + i),
        user_agent: randomFromArray(userAgents),
        country: randomFromArray(countries),
        referrer: randomFromArray(referrers),
        created_at: daysAgo(day + Math.random())
      });
    }
  }

  const { error } = await supabase
    .from('page_views')
    .insert(pageViews);

  if (error) {
    throw new Error(`Erreur creation page_views: ${error.message}`);
  }

  console.log(`   ✓ ${pageViews.length} page views creees`);
}

async function createAnalyticsDaily(workspaceId: string, projects: Project[]): Promise<void> {
  console.log('\n📈 Creation des analytics daily...');

  const analyticsDays: Array<{
    workspace_id: string;
    project_id?: string;
    date: string;
    views: number;
    unique_visitors: number;
    annotations: number;
    files_uploaded: number;
  }> = [];

  // Generer des stats agregees sur les 30 derniers jours
  for (let day = 0; day < 30; day++) {
    const date = new Date();
    date.setDate(date.getDate() - day);
    const dateStr = date.toISOString().split('T')[0];

    // Stats globales du workspace
    analyticsDays.push({
      workspace_id: workspaceId,
      date: dateStr,
      views: randomBetween(20, 100),
      unique_visitors: randomBetween(5, 30),
      annotations: randomBetween(0, 10),
      files_uploaded: randomBetween(0, 3)
    });

    // Stats par projet (pour quelques projets)
    const projectsForDay = projects.slice(0, 5);
    for (const project of projectsForDay) {
      if (Math.random() > 0.3) {
        analyticsDays.push({
          workspace_id: workspaceId,
          project_id: project.id!,
          date: dateStr,
          views: randomBetween(5, 30),
          unique_visitors: randomBetween(1, 10),
          annotations: randomBetween(0, 5),
          files_uploaded: randomBetween(0, 2)
        });
      }
    }
  }

  const { error } = await supabase
    .from('analytics_daily')
    .insert(analyticsDays);

  if (error) {
    throw new Error(`Erreur creation analytics_daily: ${error.message}`);
  }

  console.log(`   ✓ ${analyticsDays.length} entrees analytics creees`);
}

async function createTeamMembers(workspaceId: string): Promise<void> {
  console.log('\n👥 Creation des membres d\'equipe...');

  // Créer de vrais utilisateurs pour les membres d'équipe
  for (const member of TEAM_MEMBERS) {
    try {
      // Supprimer l'utilisateur existant s'il existe
      const { data: existingUsers } = await supabase.auth.admin.listUsers();
      const existingUser = existingUsers?.users?.find(u => u.email === member.email);
      if (existingUser) {
        await supabase.auth.admin.deleteUser(existingUser.id);
      }

      // Créer le nouvel utilisateur
      const { data: newUser, error: userError } = await supabase.auth.admin.createUser({
        email: member.email,
        password: 'demo123',
        email_confirm: true,
        user_metadata: {
          full_name: member.name
        }
      });

      if (userError) {
        console.log(`   Note: Erreur creation user ${member.email}: ${userError.message}`);
        continue;
      }

      // Ajouter comme membre actif de l'équipe
      const { error: memberError } = await supabase
        .from('team_members')
        .insert({
          workspace_id: workspaceId,
          user_id: newUser.user.id,
          email: member.email,
          role: member.role,
          status: 'active',
          joined_at: new Date().toISOString()
        });

      if (memberError) {
        console.log(`   Note: Erreur ajout membre ${member.email}: ${memberError.message}`);
      } else {
        console.log(`   ✓ ${member.name} (${member.role})`);
      }
    } catch (err) {
      console.log(`   Note: Erreur pour ${member.email}:`, err);
    }
  }
}

// Main execution
async function main() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('          MOQUP - Script de seed compte demo');
  console.log('═══════════════════════════════════════════════════════════\n');

  try {
    // Nettoyage
    await cleanupDemo();

    // Creation de l'utilisateur
    const userId = await createDemoUser();

    // Creation du workspace
    const workspaceId = await createWorkspace(userId);

    // Creation des clients
    const clients = await createClients(workspaceId);

    // Creation des projets
    const projects = await createProjects(workspaceId, clients);

    // Creation des fichiers
    const files = await createFiles(projects);

    // Creation des annotations
    const annotations = await createAnnotations(files, userId);

    // Creation des replies
    await createReplies(annotations);

    // Creation des activites
    await createActivities(workspaceId, projects, files);

    // Creation des page views
    await createPageViews(workspaceId, projects, files);

    // Creation des analytics daily
    await createAnalyticsDaily(workspaceId, projects);

    // Creation des membres d'equipe
    await createTeamMembers(workspaceId);

    console.log('\n═══════════════════════════════════════════════════════════');
    console.log('                    ✅ SEED TERMINE');
    console.log('═══════════════════════════════════════════════════════════');
    console.log(`\n📧 Email:    ${DEMO_EMAIL}`);
    console.log(`🔑 Password: ${DEMO_PASSWORD}`);
    console.log('\n═══════════════════════════════════════════════════════════\n');

  } catch (error) {
    console.error('\n❌ Erreur durant le seed:', error);
    process.exit(1);
  }
}

main();
