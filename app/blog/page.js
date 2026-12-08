import BlogSection from "@/components/BlogSection";
import { fetchPublishedNewsletters } from "@/services/blogService";

export const metadata = {
  title: "Blog & Media | Little Heroes Day Care Addis Ababa",
  description:
    "Expert tips on early childhood education, play-based learning, toddler milestones, and parenting advice from our educators in Addis Ababa.",
};

export default async function BlogPage() {
  const newslettersRes = await fetchPublishedNewsletters().catch(() => ({
    success: false,
    items: [],
  }));

  const initialArticles =
    newslettersRes.success && newslettersRes.items?.length > 0
      ? newslettersRes.items
      : [];

  return (
    <div className="bg-white dark:bg-[#0B1120] transition-colors duration-300">
      <BlogSection initialArticles={initialArticles} />
    </div>
  );
}
