import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import ScheduleIcon from "@mui/icons-material/Schedule";
import {
  BLOG_POSTS,
  formatBlogDate,
  getBlogPostBySlug,
} from "@/config/blog-data";
import styles from "./BlogDetail.module.css";

export async function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) return { title: "Article Not Found" };

  return {
    title: post.title,
    description: post.excerpt,
    keywords: post.tags,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      publishedTime: post.publishedDate,
      images: [{ url: post.coverImage, alt: post.coverAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: [post.coverImage],
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  const related = BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 3);
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    image: `${baseUrl}${post.coverImage}`,
    datePublished: post.publishedDate,
    author: {
      "@type": "Organization",
      name: post.authorLabel,
    },
    publisher: {
      "@type": "Organization",
      name: "Celebration Treasure",
    },
    mainEntityOfPage: `${baseUrl}/blog/${post.slug}`,
  };

  return (
    <div className={styles.page}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Article Hero */}
      <div className={styles.hero}>
        <div className={`ct-container ${styles.heroInner}`}>
          <Link href="/blog" className={styles.backLink}>
            <ArrowBackIcon className={styles.backIcon} />
            <span>Back to Blog</span>
          </Link>

          <div className={styles.metaTop}>
            <span className={styles.categoryBadge}>{post.category}</span>
            <span className={styles.metaItem}>
              <CalendarTodayIcon className={styles.metaIcon} />
              <time dateTime={post.publishedDate}>{formatBlogDate(post.publishedDate)}</time>
            </span>
            <span className={styles.metaItem}>
              <ScheduleIcon className={styles.metaIcon} />
              {post.readTime}
            </span>
          </div>

          <h1 className={styles.title}>{post.title}</h1>
          <p className={styles.excerpt}>{post.excerpt}</p>
        </div>
      </div>

      {/* Cover Image */}
      <div className={`ct-container ${styles.articleShell}`}>
        <div className={styles.coverWrap}>
          <Image
            src={post.coverImage}
            alt={post.coverAlt}
            width={1200}
            height={680}
            priority
            className={styles.coverImage}
          />
        </div>

        {/* Article Content */}
        <article className={styles.articleCard}>
          {post.sections.map((block) => (
            <section key={block.heading} className={styles.sectionBlock}>
              <h2 className={styles.sectionHeading}>{block.heading}</h2>
              {block.paragraphs.map((para, i) => (
                <p key={i} className={styles.paragraph}>
                  {para}
                </p>
              ))}
              {block.bullets && (
                <ul className={styles.bulletList}>
                  {block.bullets.map((bullet) => (
                    <li key={bullet} className={styles.bulletItem}>
                      <span className={styles.bulletDot} aria-hidden="true" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <div className={styles.ctaBar}>
            <div>
              <h3 className={styles.ctaTitle}>Ready to craft your celebration?</h3>
              <p className={styles.ctaText}>
                Explore our customizable websites, animated invitations, and digital gifts.
              </p>
            </div>
            <Link href="/explore" className={styles.ctaBtn}>
              <span>Explore Marketplace</span>
              <ArrowForwardIcon className={styles.ctaIcon} />
            </Link>
          </div>
        </article>

        {/* Related Articles */}
        <section className={styles.relatedSection} aria-labelledby="related-heading">
          <h2 id="related-heading" className={styles.relatedHeading}>
            More Celebration Ideas
          </h2>
          <div className={styles.relatedGrid}>
            {related.map((item) => (
              <Link key={item.id} href={`/blog/${item.slug}`} className={styles.relatedCard}>
                <div className={styles.relatedImgWrap}>
                  <Image
                    src={item.coverImage}
                    alt={item.coverAlt}
                    width={480}
                    height={270}
                    className={styles.relatedImg}
                  />
                </div>
                <div className={styles.relatedBody}>
                  <span className={styles.relatedCat}>{item.category}</span>
                  <h3 className={styles.relatedTitle}>{item.title}</h3>
                  <span className={styles.relatedDate}>
                    {formatBlogDate(item.publishedDate)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
