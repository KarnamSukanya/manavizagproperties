import { eq } from "drizzle-orm";
import { SettingsForms } from "@/components/dashboard/settings-forms";
import { PageHeader } from "@/components/ui/misc";
import { pageUser } from "@/lib/auth/page";
import { db, t } from "@/lib/db";
import { integrations } from "@/lib/server/env";

export const metadata = { title: "Account settings" };

export default async function SettingsPage() {
  const user = await pageUser("/dashboard/settings");
  const [prefs] = await db.select().from(t.notificationPreferences).where(eq(t.notificationPreferences.userId, user.id)).limit(1);
  return (
    <div>
      <PageHeader eyebrow="Account" title="Account settings" />
      <SettingsForms
        user={user}
        prefs={prefs ?? { inAppEnabled: true, emailEnabled: true, smsEnabled: true, whatsappEnabled: false }}
        channels={{ email: integrations.email(), sms: integrations.sms(), whatsapp: integrations.whatsapp() }}
      />
    </div>
  );
}
