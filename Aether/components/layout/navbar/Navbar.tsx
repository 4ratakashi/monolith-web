import { getLocale, getTranslations } from "next-intl/server";
import { getLatestProjects } from "@/lib/server-api";
import { AetherNavbarClient, type MegaProjectCardData } from "./NavbarClient";

function toCardData(
  project: {
    title: string;
    description: string;
    thumbnail: string | null;
    techStack: string[];
    publishedAt: string | null;
    createdAt: string;
  } | null,
): MegaProjectCardData | null {
  if (!project) return null;
  return {
    title: project.title,
    description: project.description,
    thumbnail: project.thumbnail,
    meta: project.techStack.slice(0, 2).join(" · ") || null,
    date: project.publishedAt ?? project.createdAt,
  };
}

export async function AetherNavbar() {
  const [tNav, tProjects, locale, latestResult] = await Promise.all([
    getTranslations("nav"),
    getTranslations("projects"),
    getLocale(),
    getLatestProjects(2),
  ]);

  const projects = latestResult.status === "ok" ? latestResult.data : [];
  const developmentProject = toCardData(projects[0] ?? null);
  const creativityProject = toCardData(projects[1] ?? null);

  return (
    <AetherNavbarClient
      locale={locale}
      developmentProject={developmentProject}
      creativityProject={creativityProject}
      projectsFetchFailed={latestResult.status === "error"}
      copy={{
        home: tNav("home"),
        projects: tNav("projects"),
        viewArchive: tProjects("view_archive"),
        developmentLabel: tProjects("development_label"),
        developmentDesc: tProjects("development_desc"),
        designLabel: tProjects("design_label"),
        designDesc: tProjects("design_desc"),
        labs: tNav("labs"),
        about: tNav("about"),
        contact: tNav("contact"),
        openMenu: tNav("open_menu"),
        closeMenu: tNav("close_menu"),
      }}
    />
  );
}
