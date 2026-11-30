/**
 * The published Docker image buyers install (Docker Hub). Install steps on the
 * site use only this image, never the repository or a build from source: the
 * image hands out its own install files (`renderweld init`), with a
 * docker-compose.yml pinned to the exact version it came from. `tag` is the
 * tag the install commands pull: `latest`, which every release moves, so the
 * commands never need changing for a new version. `major` is the major
 * version a licence key covers. No env imports, so client components can use
 * it.
 */
export const RENDERWELD_IMAGE = {
  name: 'renderweld/renderweld',
  tag: 'latest',
  major: '1',
} as const;
