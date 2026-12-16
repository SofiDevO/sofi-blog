import { wpquery } from "@services/wordpress";
import type { CategoryWithPosts } from "@src/types/category.type";
import type { Post } from "@src/types/post.type";

interface CategoryBySlugResponse {
  category: {
    name: string;
    slug: string;
    databaseId: number;
    posts: {
      nodes: any[];
    };
  } | null;
}

export const getCategoryBySlug = async (
  slug: string,
): Promise<CategoryWithPosts | undefined> => {
  const data = await wpquery<CategoryBySlugResponse>({
    query: `
        query getCategoryBySlug($slug: ID!) {
            category(id: $slug, idType: SLUG) {
                name
                slug
                databaseId
                posts {
                    nodes {
                        categories {
                            nodes {
                                name
                                slug
                                parentId
                                databaseId
                            }
                        }
                        excerpt(format: RENDERED)
                        author {
                            node {
                                avatar {
                                    url
                                }
                                firstName
                                lastName
                                name
                                slug
                            }
                        }
                        date
                        featuredImage {
                            node {
                                altText
                                mediaItemUrl
                                srcSet(size: MEDIUM)
                                sizes(size: LARGE)
                                link
                                sourceUrl(size: LARGE)
                            }
                        }
                        slug
                        title(format: RENDERED)
                    }
                }
            }
        }
    `,
    variables: { slug },
  });

  const category = data?.category;
  if (!category) return undefined;

  return {
    name: category.name,
    slug: category.slug,
    databaseId: category.databaseId,
    posts: category.posts?.nodes?.map((post: any): Post => {
      return {
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt.replace(/\[.*?\]/g, "..."),
        date: post.date,
        image: post?.featuredImage?.node,
        author: post.author?.node,
        categories: post?.categories?.nodes,
      };
    }) ?? [],
  };
};
