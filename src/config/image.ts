/**
 * The published Docker image buyers install (Docker Hub). Install steps on the
 * site use only this image, never the repository or a build from source: the
 * image hands out its own install files (`renderweld init`). `tag` is the
 * major version a licence key covers. No env imports, so client components
 * can use it.
 */
export const RENDERWELD_IMAGE = {
  name: 'renderweld/renderweld',
  tag: '1',
} as const;
