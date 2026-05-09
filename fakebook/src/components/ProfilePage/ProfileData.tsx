import { Divider } from "primereact/divider";
import { Tag } from "primereact/tag";

interface ProfileDataProps {
  profile: {
    username: string;
    email: string;
    firstName: string;
    lastName: string;
    gender: string;
    birth: string;
  };
}

function Row({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="fb-profile-data-row">
      <span className="fb-profile-data-label">{label}</span>
      <span className="fb-profile-data-value">{value || "—"}</span>
    </div>
  );
}

function ProfileData({ profile }: ProfileDataProps) {
  return (
    <section className="fb-profile-card">
      <h3 className="fb-profile-card-title">Bemutatkozás</h3>
      <p className="fb-profile-card-subtitle">A nyilvános profiladatok egy helyen.</p>
      <div className="fb-profile-data-list">
        <Row label="Felhasználónév" value={profile.username} />
        <Divider className="my-1" />

        <Row label="Email" value={profile.email} />
        <Divider className="my-1" />

        <Row label="Vezetéknév" value={profile.lastName} />
        <Divider className="my-1" />

        <Row label="Keresztnév" value={profile.firstName} />
        <Divider className="my-1" />

        <div className="fb-profile-data-row">
          <span className="fb-profile-data-label">Nem</span>
          <Tag
            value={profile.gender || "Nincs megadva"}
            severity={profile.gender ? "info" : "warning"}
          />
        </div>

        <Divider className="my-1" />

        <Row label="Születési dátum" value={profile.birth} />
      </div>
    </section>
  );
}

export default ProfileData;