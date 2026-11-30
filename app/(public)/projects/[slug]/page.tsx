import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Download, Globe, Lock, Tag } from "lucide-react";
import { notFound } from "next/navigation";
import { getProjectBySlug, projects } from "@/lib/data/projects";
import { buildMetadata } from "@/lib/seo";
import { SITE_URL } from "@/lib/site-config";
import { ShareButton } from "@/components/shared/share-button";
import { GithubIcon } from "@/components/shared/brand-icons";
import { createClient } from "@/lib/supabase/server";

// Case-study copy in lib/data/projects.ts marks file names and identifiers
// with `backticks`; render those spans as inline code, styled to match
// `.markdown-body code` in app/globals.css. Plain text only — no markdown.
function renderWithInlineCode(text: string) {
  return text.split(/`([^`]+)`/).map((part, i) =>
    i % 2 === 1 ? (
      <code
        key={i}
        className="rounded-sm bg-surface-alt px-[0.375em] py-[0.125em] font-mono text-[0.875em]"
      >
        {part}
      </code>
    ) : (
      part
    ),
  );
}

// A blank line in a field's text starts a new paragraph, so long case
// studies stay readable instead of one wall of text.
function renderParagraphs(text: string) {
  return text.split(/\n\s*\n/).map((paragraph, i) => (
    <p key={i} className="text-body text-text-secondary">
      {renderWithInlineCode(paragraph.trim())}
    </p>
  ));
}

function renderSection(section: { heading: string; body: string }) {
  return (
    <section key={section.heading}>
      <h2 className="text-h3 font-semibold text-text-primary">
        {section.heading}
      </h2>
      <div className="mt-2 flex flex-col gap-3">
        {renderParagraphs(section.body)}
      </div>
    </section>
  );
}

type Shot = { src: string; alt: string; width: number; height: number };

// Portrait phone screenshots sit three across; landscape (tablet) ones two
// across, so they stay large enough to read.
function renderShotGrid(shots: Shot[]) {
  const landscape = shots.every((shot) => shot.width > shot.height);
  return (
    <div
      className={
        landscape
          ? "mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"
          : "mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3"
      }
    >
      {shots.map((shot) => (
        <Image
          key={shot.src}
          src={shot.src}
          alt={shot.alt}
          width={shot.width}
          height={shot.height}
          sizes={
            landscape
              ? "(min-width: 640px) 330px, 100vw"
              : "(min-width: 640px) 216px, 50vw"
          }
          className="h-auto w-full rounded-lg border border-border"
        />
      ))}
    </div>
  );
}

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return { title: "Project" };
  // seo-specification.md §4: a page's own image for OG/Twitter — the
  // project's dedicated share image if it has one, else its hero image,
  // else the site-wide default.
  const previewImage = project.ogImage ?? project.image;
  return buildMetadata({
    title: project.seoTitle ?? project.name,
    description: project.shortDescription,
    path: `/projects/${project.slug}`,
    ...(previewImage
      ? { image: previewImage.src, imageAlt: previewImage.alt }
      : {}),
  });
}

// projects-specification.md §4.4's recommended case-study structure —
// Overview → Problem → Goals → Solution → Architecture → Frontend →
// Backend → Database → Challenges → Technical Decisions → Results →
// Lessons Learned → Links. Optional extras (§4.5), each omitted when empty:
// Screenshots and Highlights after Solution, a disclaimer at the very end.
export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) notFound();
  // A `const` re-binding so TS's narrowing survives inside the closure
  // below — narrowing from the `notFound()` guard above doesn't carry into
  // a nested function referencing the original `project` binding.
  const proj = project;

  type Section = { heading: string; body: string };
  const leadSections: Section[] = [
    { heading: "Problem", body: project.problem },
    { heading: "Goals", body: project.goals },
    { heading: "Solution", body: project.solution },
  ];
  const sections: Section[] = [
    { heading: "Architecture", body: project.architecture },
    { heading: "Frontend", body: project.frontend },
    { heading: "Backend", body: project.backend },
    { heading: "Database", body: project.database },
    { heading: "Challenges", body: project.challenges },
    { heading: "Technical Decisions", body: project.technicalDecisions },
    { heading: "Results", body: project.results },
    { heading: "Lessons Learned", body: project.lessonsLearned },
  ];

  // Share only appears in the bottom occurrence of this row, not the one
  // right under the header, and always comes last. App projects (§4.5) add
  // Download APK and All Releases after GitHub Repo, in both rows.
  const hasLinks =
    proj.liveUrl ||
    proj.repoUrl ||
    proj.codeOnRequest ||
    proj.downloadUrl ||
    proj.downloads?.length ||
    proj.releasesUrl;
  // Several apps → one labelled button each; otherwise the single one.
  const downloadLinks =
    proj.downloads ??
    (proj.downloadUrl
      ? [{ label: "Download APK", url: proj.downloadUrl }]
      : []);
  function renderLinkButtons(includeShare: boolean) {
    if (!hasLinks && !includeShare) return null;
    return (
      <div className="flex flex-wrap items-center gap-3 text-small">
        {proj.liveUrl ? (
          <a
            href={proj.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-4 font-medium text-primary-foreground transition-colors hover:opacity-90"
          >
            <Globe className="h-4 w-4" aria-hidden="true" />
            Live App
          </a>
        ) : null}
        {proj.repoUrl ? (
          <a
            href={proj.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border px-4 font-medium text-text-primary transition-colors hover:bg-surface-alt"
          >
            <GithubIcon className="h-4 w-4" aria-hidden="true" />
            GitHub Repo
          </a>
        ) : null}
        {proj.codeOnRequest ? (
          <Link
            href="/contact"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border px-4 font-medium text-text-primary transition-colors hover:bg-surface-alt"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            Code on request
          </Link>
        ) : null}
        {downloadLinks.map((download) => (
          <a
            key={download.url}
            href={download.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border px-4 font-medium text-text-primary transition-colors hover:bg-surface-alt"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {download.label}
          </a>
        ))}
        {proj.releasesUrl ? (
          <a
            href={proj.releasesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border px-4 font-medium text-text-primary transition-colors hover:bg-surface-alt"
          >
            <Tag className="h-4 w-4" aria-hidden="true" />
            All Releases
          </a>
        ) : null}
        {includeShare ? (
          <ShareButton
            url={`${SITE_URL}/projects/${proj.slug}`}
            title={proj.name}
            variant="outline"
          />
        ) : null}
      </div>
    );
  }

  const linkButtons = renderLinkButtons(false);

  // Reciprocal half of Related Content (blog-admin-specification.md §3.2 —
  // "this is a two-way relationship, not one-directional"). Same
  // published-only filter RLS already enforces, never a separate query.
  const supabase = await createClient();
  const { data: relatedPosts } = await supabase
    .from("posts")
    .select("slug, title, excerpt")
    .eq("status", "published")
    .eq("related_project_slug", proj.slug);

  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <Link
        href="/projects"
        className="text-small font-medium text-text-secondary underline underline-offset-2 hover:text-text-primary"
      >
        ← All Projects
      </Link>

      <header className="mt-6 flex flex-col gap-4">
        {project.image ? (
          <Image
            src={project.image.src}
            alt={project.image.alt}
            width={1440}
            height={900}
            priority
            sizes="(min-width: 672px) 672px, 100vw"
            className="mb-2 aspect-16/10 w-full rounded-lg border border-border object-cover object-top"
          />
        ) : null}
        <h1 className="text-h1 font-semibold text-text-primary">
          {project.name}
        </h1>
        <p className="text-body-lg text-text-secondary">
          {renderWithInlineCode(project.shortDescription)}
        </p>
        <p className="text-small text-text-secondary">
          <span className="font-medium text-text-primary">Role:</span>{" "}
          {renderWithInlineCode(project.role)}
        </p>
        {project.techStack.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {project.techStack.map((tech) => (
              <span
                key={tech}
                className="rounded-full bg-surface-alt px-2.5 py-0.5 text-tiny text-text-secondary"
              >
                {tech}
              </span>
            ))}
          </div>
        ) : null}
        {linkButtons}
      </header>

      <div className="mt-10 flex flex-col gap-8">
        {leadSections.map(renderSection)}
        {project.screenshotGroups && project.screenshotGroups.length > 0 ? (
          <section>
            <h2 className="text-h3 font-semibold text-text-primary">
              Screenshots
            </h2>
            <div className="mt-3 flex flex-col gap-6">
              {project.screenshotGroups.map((group) => (
                <div key={group.title}>
                  <h3 className="text-body-lg font-semibold text-text-primary">
                    {group.title}
                  </h3>
                  {group.caption ? (
                    <p className="mt-1 text-small text-text-secondary">
                      {group.caption}
                    </p>
                  ) : null}
                  {renderShotGrid(group.shots)}
                </div>
              ))}
            </div>
          </section>
        ) : project.screenshots && project.screenshots.length > 0 ? (
          <section>
            <h2 className="text-h3 font-semibold text-text-primary">
              Screenshots
            </h2>
            {renderShotGrid(project.screenshots)}
          </section>
        ) : null}
        {project.highlights && project.highlights.length > 0 ? (
          <section>
            <h2 className="text-h3 font-semibold text-text-primary">
              Highlights
            </h2>
            <ul className="mt-2 flex list-disc flex-col gap-2 pl-5 text-body text-text-secondary">
              {project.highlights.map((highlight) => (
                <li key={highlight}>{renderWithInlineCode(highlight)}</li>
              ))}
            </ul>
          </section>
        ) : null}
        {sections.map(renderSection)}
      </div>

      {relatedPosts && relatedPosts.length > 0 ? (
        <div className="mt-10 border-t border-border pt-6">
          <p className="text-small font-medium text-text-secondary">
            Related Writing
          </p>
          <div className="mt-2 flex flex-col gap-2">
            {relatedPosts.map((relatedPost) => (
              <Link
                key={relatedPost.slug}
                href={`/blog/${relatedPost.slug}`}
                className="block rounded-lg border border-border bg-surface p-4 transition-colors hover:border-accent"
              >
                <p className="font-semibold text-text-primary">
                  {relatedPost.title}
                </p>
                <p className="mt-1 text-small text-text-secondary">
                  {relatedPost.excerpt}
                </p>
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-10 border-t border-border pt-6">
        {renderLinkButtons(true)}
      </div>

      {project.disclaimer ? (
        <p className="mt-8 text-tiny text-text-secondary">
          {project.disclaimer}
        </p>
      ) : null}
    </main>
  );
}
