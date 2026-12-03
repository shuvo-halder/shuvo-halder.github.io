// Schemas are shared. Each model belongs to the current request's connection.
import { Schema, type Connection, type Model } from 'mongoose';

const tierSchema = new Schema(
  {
    name: { type: String, required: true },
    price: { type: Number, required: true },
    deliveryDays: { type: Number, required: true },
    label: { type: String, default: '' },
  },
  { _id: false }
);

const baseOpts = { timestamps: true };

const profileSchema = new Schema(
  {
    name: String,
    role: String,
    tagline: String,
    bio: String,
    bio2: String,
    email: String,
    phone: String,
    whatsapp: String,
    location: String,
    github: String,
    linkedin: String,
    devto: String,
    fiverr: String,
    imageUrl: String,
    resumeUrl: String,
    heroRoles: { type: [String], default: [] },
  },
  baseOpts
);

const skillSchema = new Schema(
  {
    title: String,
    command: String,
    items: { type: [String], default: [] },
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  baseOpts
);

const experienceSchema = new Schema(
  {
    role: String,
    company: String,
    period: String,
    points: { type: [String], default: [] },
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  baseOpts
);

const projectSchema = new Schema(
  {
    title: String,
    slug: { type: String, unique: true, sparse: true },
    description: String,
    tech: { type: [String], default: [] },
    githubUrl: String,
    category: String,
    badge: String,
    langDot: String,
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  baseOpts
);

const serviceSchema = new Schema(
  {
    title: String,
    slug: { type: String, unique: true, sparse: true },
    description: String,
    tech: { type: [String], default: [] },
    tiers: { type: [tierSchema], default: [] },
    imageUrl: String,
    fiverrUrl: String,
    bannerCommand: String,
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  baseOpts
);

const educationSchema = new Schema(
  {
    degree: String,
    school: String,
    period: String,
    detail: String,
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  baseOpts
);

const certificationSchema = new Schema(
  {
    title: String,
    year: String,
    issuer: String,
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  baseOpts
);

const articleSchema = new Schema(
  {
    title: String,
    url: String,
    coverImage: String,
    publishedAt: String,
    readingTimeMinutes: Number,
    description: String,
    tags: { type: [String], default: [] },
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  baseOpts
);

const faqSchema = new Schema(
  {
    question: String,
    answer: String,
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  baseOpts
);

const messageSchema = new Schema(
  {
    name: String,
    email: String,
    subject: String,
    message: String,
    read: { type: Boolean, default: false },
  },
  baseOpts
);

const adminSchema = new Schema(
  {
    email: { type: String, unique: true, required: true },
    passwordHash: { type: String, required: true },
    /** Sessions signed before this moment are no longer valid. */
    sessionsValidFrom: Date,
  },
  baseOpts
);

// Site settings: keys are allow-listed in lib/admin-config.ts.
const settingSchema = new Schema({}, { ...baseOpts, strict: false });

// Uploaded photos and PDFs. Vercel has no writable disk, so they live in MongoDB.
const mediaSchema = new Schema(
  {
    filename: { type: String, required: true },
    mime: { type: String, required: true },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true },
  },
  baseOpts
);

// Login and contact form tries per visitor; rows delete themselves.
const rateLimitSchema = new Schema({
  key: { type: String, unique: true, required: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export function bindModels(connection: Connection) {
  function model(name: string, schema: Schema): Model<any> {
    return connection.models[name] ?? connection.model(name, schema);
  }

  const collections = {
    get site() { return model('Setting', settingSchema); },
    get profile() { return model('Profile', profileSchema); },
    get skills() { return model('Skill', skillSchema); },
    get experience() { return model('Experience', experienceSchema); },
    get projects() { return model('Project', projectSchema); },
    get services() { return model('Service', serviceSchema); },
    get education() { return model('Education', educationSchema); },
    get certifications() { return model('Certification', certificationSchema); },
    get articles() { return model('Article', articleSchema); },
    get faqs() { return model('Faq', faqSchema); },
    get messages() { return model('Message', messageSchema); },
  } satisfies Record<string, Model<any>>;

  return {
    connection,
    collections: collections as Record<string, Model<any>>,
    get admin() { return model('Admin', adminSchema); },
    get media() { return model('Media', mediaSchema); },
    get rateLimit() { return model('RateLimit', rateLimitSchema); },
  };
}

export type Database = ReturnType<typeof bindModels>;
