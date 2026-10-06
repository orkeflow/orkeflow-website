"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/lib/auth/actions";
import { ROLE_LABEL } from "@/lib/panel/labels";
import { inviteMember } from "@/lib/team/actions";
import { ASSIGNABLE_ROLES } from "@/lib/team/validation";
import { FormMessage } from "@/components/panel/form-message";

type Org = { id: string; name: string };

export function InviteForm({ orgs }: { orgs: Org[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(inviteMember, {});
  const [role, setRole] = useState("team");
  const [orgId, setOrgId] = useState(orgs[0]?.id ?? "new");
  return (
    <form action={action} className="grid max-w-md gap-4">
      <div className="grid gap-2">
        <label htmlFor="inv-email" className="field-label">E-posta</label>
        <input id="inv-email" name="email" type="email" required className="field-input" />
      </div>
      <div className="grid gap-2">
        <label htmlFor="inv-name" className="field-label">Ad soyad</label>
        <input id="inv-name" name="fullName" required maxLength={120} className="field-input" />
      </div>
      <div className="grid gap-2">
        <label htmlFor="inv-role" className="field-label">Rol</label>
        <select id="inv-role" name="role" value={role} onChange={(e) => setRole(e.target.value)} className="field-input">
          {ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
        </select>
      </div>
      {role === "client" && (
        <>
          <div className="grid gap-2">
            <label htmlFor="inv-org" className="field-label">Organizasyon</label>
            <select id="inv-org" name="orgId" value={orgId} onChange={(e) => setOrgId(e.target.value)} className="field-input">
              {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              <option value="new">+ Yeni organizasyon</option>
            </select>
          </div>
          {orgId === "new" && (
            <div className="grid gap-2">
              <label htmlFor="inv-neworg" className="field-label">Yeni organizasyon adı</label>
              <input id="inv-neworg" name="newOrgName" required maxLength={120} className="field-input" />
            </div>
          )}
        </>
      )}
      <FormMessage state={state} />
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>Davet gönder</button>
    </form>
  );
}
