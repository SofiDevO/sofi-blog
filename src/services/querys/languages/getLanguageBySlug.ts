import { wpquery } from "@services/wordpress";
import type {
  LanguageDetailResponse,
  Node,
} from "@src/types/LanguageDetail.type";

export const getLanguageBySlug = async (
  slug: string,
): Promise<Node | undefined> => {
  const data = await wpquery<LanguageDetailResponse>({
    query: `
        query getLanguageBySlug($slug: String!) {
            languages(where: { name: $slug }) {
                nodes {
                featuredImage {
                  node {
                    mediaItemUrl
                    altText
                    sizes(size: MEDIUM_LARGE)
                    srcSet(size: MEDIUM)
                  }
                }
                seo{
                  metaDesc
                }
                curso {
                    icon {
                    node {
                        srcSet(size: MEDIUM)
                        sizes(size: MEDIUM)
                        mediaItemUrl
                    }
                    }
                    modulo {
                    nodes {
                        ... on Module {
                        title
                        slug
                        moduleFields {
                          leccion
                          modulo
                        }
                        }
                    }
                    }
                }
                slug
                title
                content(format: RENDERED)
                }
            }
        }
    `,
    variables: { slug },
  });

  return data?.languages?.nodes?.[0];
};
