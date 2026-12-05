import 'server-only';

import { join } from 'node:path';
import { readProjectSnapshot, queryProjectSnapshot, projectSummary } from './project-data';
import type { ProjectFull, ProjectSnapshot, ProjectsArchiveFilters } from './project-types';
import {
  CONTENT_PREVIEW_LIMIT,
  selectProjectCategoryPreviews,
  selectRelatedProjectPreviews,
  type RelatedProjectOptions,
} from './preview-selection';

export type { ProjectFull, ProjectSummary, ProjectTestimonial, ProjectsArchiveFilters, ProjectSearchResult, TermLite } from './project-types';

let snapshot: ProjectSnapshot | undefined;
function deployedProjects(): ProjectSnapshot {
  // This private artifact is generated before Next builds and travels with the
  // deployment. Runtime APIs never consult Directus or WordPress for projects.
  snapshot ??= readProjectSnapshot(join(process.cwd(), '.generated', 'projects.json'));
  return snapshot;
}

export async function listProjectsPaged(options: { first?: number; after?: string | null; filters?: ProjectsArchiveFilters } = {}) {
  return queryProjectSnapshot(deployedProjects(), options);
}

export async function listProjectSlugs(): Promise<string[]> {
  return deployedProjects().projects.map((project) => project.slug);
}

export async function getProjectBySlug(slug: string): Promise<ProjectFull | null> {
  return deployedProjects().projects.find((project) => project.slug === slug.trim()) ?? null;
}

export async function listProjectFilterTerms() {
  return deployedProjects().terms;
}

export async function listRecentProjectsPoolForFilters(perType = CONTENT_PREVIEW_LIMIT) {
  return selectProjectCategoryPreviews(deployedProjects().projects, ['shingle', 'metal', 'tile'], perType).map(projectSummary);
}

export async function listRelatedProjects(options: RelatedProjectOptions = {}) {
  return selectRelatedProjectPreviews(deployedProjects().projects, options).map(projectSummary);
}

export async function listProjectSitemapEntries() {
  return deployedProjects().projects.filter((project) => !project.noindex);
}
