import { getPostData, getSortedPostsData } from "@/lib/posts";
import { getSortedContentByType } from "@/lib/content";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft, HeartHandshake } from "lucide-react";
import Link from "next/link";
import Footer from "@/components/Footer";
import Zoom from "react-medium-image-zoom";
import "react-medium-image-zoom/dist/styles.css";
import SkillTag from "@/components/SkillTag";

export async function generateStaticParams() {
  // Posts and articles both render here until SIDE-53 moves articles to /articles/[slug].
  const posts = [...getSortedPostsData(), ...getSortedContentByType("articles")];
  return posts.map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPostData(slug);
  if (!post) return { title: "Post Not Found" };

  return {
    title: `${post.frontMatter.title} - Benjamin Sanchez Zebadua`,
    description: post.frontMatter.description,
    alternates: {
      canonical: `/entry/${slug}`,
    },
    openGraph: {
      url: `/entry/${slug}`,
    },
  };
}

export default async function Entry({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPostData(slug);

  if (!post) {
    notFound();
  }

  return (
    <main id="main-content" className="flex-grow bg-primary pt-32 min-h-screen">
      <div className="max-w-4xl mx-auto px-8 lg:px-8 mb-24">
        {/* Navigation */}
        <Link
          href="/"
          data-umami-event="portfolio-return"
          className="inline-flex items-center text-accent mb-12 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Portfolio
        </Link>

        {/* Header */}
        <header className="mb-12 border-b border-white/10 pb-12">
          <div className="flex items-center space-x-4 mb-6">
            {post.frontMatter.type === "story" ? (
              <span className="text-accent tracking-widest text-sm font-semibold uppercase flex items-center">
                <HeartHandshake className="w-4 h-4 mr-2" />
                Leadership in Action
              </span>
            ) : (
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-300">
                {post.frontMatter.category}
              </span>
            )}
            <span className="w-1.5 h-1.5 bg-accent rounded-full" />
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-300">
              {new Date(post.frontMatter.date).toLocaleDateString('en-CA', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                timeZone: 'UTC'
              })}
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-white mb-6 leading-tight">
            {post.frontMatter.title}
          </h1>
          <p className="text-xl text-gray-300">
            {post.frontMatter.description}
          </p>
          {post.frontMatter.type !== "story" && post.frontMatter.tags && post.frontMatter.tags.length > 0 && (
            <div className="flex flex-wrap mt-6">
              {post.frontMatter.tags.map((tag) => (
                <SkillTag key={tag} tag={tag} />
              ))}
            </div>
          )}
        </header>

        {/* Markdown Content */}
        <article className="prose prose-invert prose-emerald max-w-none 
          prose-headings:font-serif prose-headings:text-white
          prose-p:text-gray-300 prose-p:leading-relaxed
          prose-strong:text-white prose-strong:font-semibold
          prose-a:text-accent prose-a:no-underline hover:prose-a:text-white prose-a:break-all
          prose-blockquote:border-l-accent prose-blockquote:bg-white/5 prose-blockquote:py-1 prose-blockquote:px-6 prose-blockquote:rounded-r-sm
          prose-code:text-accent prose-code:bg-white/5 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-sm
          prose-pre:bg-[#081426] prose-pre:border prose-pre:border-white/10 prose-pre:max-w-full prose-pre:overflow-x-auto custom-scrollbar
          break-words
          mb-20"
        >
          <ReactMarkdown 
            remarkPlugins={[remarkGfm]}
            components={{
              table: ({ node, ...props }) => (
                <div className="overflow-x-auto my-8 rounded-lg border border-slate-800 shadow-inner custom-scrollbar">
                  <table className="min-w-[600px] w-full" {...props} />
                </div>
              ),
              img: ({ node, ...props }) => {
                const src = props.src || "";
                const webpSrc = typeof src === 'string' ? src.replace(/\.(jpg|jpeg|png)$/i, ".webp") : (src as unknown as string);
                return (
                  <Zoom zoomMargin={45}>
                    <picture>
                      <source srcSet={webpSrc} type="image/webp" />
                      <img {...props} fetchPriority="high" decoding="async" className="rounded-lg shadow-md max-w-full h-auto cursor-zoom-in my-8 mx-auto block" />
                    </picture>
                  </Zoom>
                );
              },
              p: ({ node, children, ...props }) => {
                const hasImage = node?.children?.some(
                  (child: { type?: string; tagName?: string }) => child.type === 'element' && child.tagName === 'img'
                );
                if (hasImage) {
                  return <>{children}</>;
                }
                return <p className="mb-6 leading-relaxed text-slate-300" {...props}>{children}</p>;
              }
            }}
          >
            {post.content}
          </ReactMarkdown>
        </article>

        {/* Bottom Tags */}
        {post.frontMatter.type !== "story" && post.frontMatter.tags && post.frontMatter.tags.length > 0 && (
          <div className="border-t border-white/10 pt-8 mt-8">
            <div className="flex flex-wrap">
              {post.frontMatter.tags.map((tag) => (
                <SkillTag key={tag} tag={tag} />
              ))}
            </div>
          </div>
        )}
      </div>
      <Footer />
    </main>
  );
}
