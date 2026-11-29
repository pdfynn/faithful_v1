import { getProfile } from "@/lib/data/profile";
import { getTagsWithIds } from "@/lib/data/prayers";
import { Card } from "@/components/ui/Card";
import { ProfileForm } from "@/components/settings/ProfileForm";
import { TagManager } from "@/components/settings/TagManager";
import { ReflectionToneSelector } from "@/components/settings/ReflectionToneSelector";
import { DangerZone } from "@/components/settings/DangerZone";
import { Button } from "@/components/ui/Button";
import { logout } from "@/lib/actions/auth";

export default async function SettingsPage() {
  const [profile, tags] = await Promise.all([getProfile(), getTagsWithIds()]);

  return (
    <div className="px-6 py-12 max-w-[720px] mx-auto">
      <h1 className="font-serif text-[30px] mb-1">Settings</h1>
      <p className="text-sm text-muted mb-11">
        Manage your profile, tags, and how Faithful reflects with you.
      </p>

      <Card className="p-9 mb-7">
        <h2 className="font-serif text-[19px] mb-6">Profile</h2>
        <ProfileForm name={profile.displayName} email={profile.email} />
      </Card>

      <Card className="p-9 mb-7">
        <h2 className="font-serif text-[19px] mb-5">Manage tags</h2>
        <TagManager initialTags={tags} />
      </Card>

      <Card className="p-9 mb-7">
        <h2 className="font-serif text-[19px] mb-1">Reflection style</h2>
        <p className="text-[13px] text-muted mb-5">
          Choose how Faithful responds to your prayers.
        </p>
        <ReflectionToneSelector initialTone={profile.reflectionTone} />
      </Card>

      <Card className="p-9">
        <h2 className="font-serif text-[19px] mb-5">Account</h2>
        <form action={logout}>
          <Button type="submit" variant="outline" size="md">
            Log out
          </Button>
        </form>
        <DangerZone />
      </Card>
    </div>
  );
}
