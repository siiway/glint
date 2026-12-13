import { Button, Spinner } from "@fluentui/react-components";
import { DeleteRegular } from "@fluentui/react-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  PageHeader,
  SettingsCard,
  SettingsEmpty,
  SettingsPage,
  SettingsTable,
  SettingsToast,
  useConfirm,
  useToastMessage,
} from "@siiway/ui-react";
import { CopyButton } from "../CopyButton";
import { useI18n } from "../../i18n";
import { api } from "../../lib/client";
import { queryKeys } from "../../lib/queryKeys";

export function ShareLinksSection({ spaceId }: { spaceId: string }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { confirm, confirmDialog } = useConfirm();
  const { message, showMsg } = useToastMessage();

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.shareLinks(spaceId),
    queryFn: () => api.listTeamShareLinks(spaceId),
    staleTime: 30_000,
  });

  const remove = useMutation({
    mutationFn: (linkId: string) => api.deleteShareLink(spaceId, linkId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.shareLinks(spaceId),
      });
      showMsg("success", t.settingsSaveSuccess);
    },
    onError: () => showMsg("error", t.deleteFailed),
  });

  if (isLoading) {
    return (
      <div className="glint-center">
        <Spinner size="small" label={t.settingsLoadingSettings} />
      </div>
    );
  }

  const links = data?.links ?? [];

  return (
    <SettingsPage>
      <PageHeader title={t.settingsShareLinksTitle} />
      <SettingsToast message={message} />

      <SettingsCard title={t.linksDialogTitle} description={t.linksDialogDesc}>
        {links.length === 0 ? (
          <SettingsEmpty>{t.linksEmpty}</SettingsEmpty>
        ) : (
          <SettingsTable>
            <table className="glint-table">
              <thead>
                <tr>
                  <th>{t.settingsShareLinksSet}</th>
                  <th>{t.settingsShareLinksName}</th>
                  <th>{t.settingsShareLinksPermissions}</th>
                  <th>{t.settingsShareLinksRestricted}</th>
                  <th aria-label={t.shareCopyLink} />
                </tr>
              </thead>
              <tbody>
                {links.map((link) => {
                  const perms = [
                    link.canView && t.linksPermView,
                    link.canCreate && t.linksPermCreate,
                    link.canEdit && t.linksPermEdit,
                    link.canComplete && t.linksPermComplete,
                    link.canDelete && t.linksPermDelete,
                    link.canComment && t.linksPermComment,
                    link.canReorder && t.linksPermReorder,
                  ]
                    .filter(Boolean)
                    .join(", ");
                  return (
                    <tr key={link.id}>
                      <td>{link.setName ?? "—"}</td>
                      <td>{link.name || "—"}</td>
                      <td className="glint-muted">{perms || "—"}</td>
                      <td>
                        {link.allowedEmails
                          ? t.settingsShareLinksRestricted
                          : t.settingsShareLinksPublic}
                      </td>
                      <td className="glint-row glint-row-end">
                        <CopyButton
                          text={`${window.location.origin}/shared/${link.token}`}
                          label={t.shareCopyLink}
                        />
                        <Button
                          appearance="subtle"
                          size="small"
                          icon={<DeleteRegular />}
                          aria-label={t.linksDelete}
                          onClick={() => {
                            void (async () => {
                              const ok = await confirm({
                                title: t.linksDelete,
                                body: t.linksDeleteConfirm,
                                confirmLabel: t.delete,
                              });
                              if (ok) remove.mutate(link.id);
                            })();
                          }}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </SettingsTable>
        )}
      </SettingsCard>

      {confirmDialog}
    </SettingsPage>
  );
}
