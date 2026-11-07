"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/lib/auth/actions";
import { ROLE_LABEL } from "@/lib/panel/labels";
import { changeMemberRole } from "@/lib/team/actions";
import { ASSIGNABLE_ROLES, type AssignableRole } from "@/lib/team/validation";
import { FormMessage } from "@/components/panel/form-message";

type Org = { id: string; name: string };

export function RoleForm({ userId, role, orgId, orgs }: { userId: string; role: AssignableRole; orgId: string | null; orgs: Org[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(changeMemberRole, {});
  const [nextRole, setNextRole] = useState<string>(role);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <label className="sr-only" htmlFor={`role-${userId}`}>Rol</label>
      <select id={`role-${userId}`} name="role" value={nextRole} onChange={(e) => setNextRole(e.target.value)} className="field-input w-auto">
        {ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
      </select>
      {nextRole === "client" && (
        <>
          <label className="sr-only" htmlFor={`org-${userId}`}>Organizasyon</label>
          <select id={`org-${userId}`} name="orgId" defaultValue={orgId ?? orgs[0]?.id} className="field-input w-auto">
            {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </>
      )}
      <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>Kaydet</button>
      <FormMessage state={state} />
    </form>
  );
}
