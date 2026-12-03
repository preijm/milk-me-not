import { ReloadOnNavigation } from "./ReloadOnNavigation";
import { UpdateModal } from "./UpdateModal";

/**
 * How an open tab learns about a deploy
 * - A newer build: a full load on the next link click, without a notice
 * - A major release: a modal dialog
 */
export function VersionCheck() {
  return (
    <>
      <ReloadOnNavigation />
      <UpdateModal />
    </>
  );
}
