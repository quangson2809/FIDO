export interface RoleDraft {
  code: string;
  name: string;
  description: string;
  permissionIds: number[];
}

export const emptyRole: RoleDraft = {
  code: '',
  name: '',
  description: '',
  permissionIds: [],
};

export const togglePermission = (draft: RoleDraft, permissionId: number): RoleDraft => ({
  ...draft,
  permissionIds: draft.permissionIds.includes(permissionId)
    ? draft.permissionIds.filter((id) => id !== permissionId)
    : [...draft.permissionIds, permissionId],
});
