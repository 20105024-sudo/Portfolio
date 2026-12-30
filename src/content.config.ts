import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(), summary: z.string(), date: z.string(), order: z.number(), context: z.string(),
    role: z.string().optional(),
    group: z.enum(['main', 'building']).default('main'), // 'building' projects go under Building drawings and 3D models
    tools: z.array(z.string()).default([]),
    drawing: z.string().optional(), // a file name in src/drawings, without .svg
    cover: z.string().optional(),   // a file name in public/images/projects; replaces the drawing
    coverAlt: z.string().default(''),
    gallery: z.array(z.object({ file: z.string(), caption: z.string() })).default([]),
  }),
});
export const collections = { projects };
