import { wpquery } from "@services/wordpress";
import type {
  ModuleBySlugResponse,
  ModuleNode,
} from "@src/types/moduleDetail.type";

export const getModuleBySlug = async (
  slug: string,
): Promise<ModuleNode | undefined> => {
  const data = await wpquery<ModuleBySlugResponse>({
    query: `
      query getModuleBySlug($slug: ID!) {
        module(id: $slug, idType: SLUG) {
          seo {
            metaDesc
          }
          databaseId
          slug
          title
          moduleFields {
            leccion
            modulo
            recursos {
              node {
                mediaItemUrl
              }
            }
            multimedia
          }
          content(format: RENDERED)
          date
          featuredImage {
            node {
              altText
              mediaItemUrl
              sizes(size: MEDIUM)
              srcSet(size: MEDIUM)
            }
          }
        }
      }
    `,
    variables: { slug },
  });

  return data?.module ?? undefined;
};
