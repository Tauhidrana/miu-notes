import NotFoundScreen from "@/components/not-found-screen";

/**
 * Root not-found page.
 *
 * Rendered for unmatched URLs and for notes that no longer exist or are no
 * longer published. The note proxy sets the HTTP status to 404 before this
 * page renders, so the response is a genuine 404 rather than a soft one.
 */
export default function NotFound() {
  return <NotFoundScreen />;
}
