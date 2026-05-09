import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { InputText } from "primereact/inputtext";
import { InputTextarea } from "primereact/inputtextarea";
import { Button } from "primereact/button";
import { Card } from "primereact/card";
import { apiFetch, buildAuthHeaders, readErrorMessage } from "../../lib/api";

interface Group {
  id: string;
  name: string;
  description?: string;
  createdBy: string;
  members: string[];
}

function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const username = localStorage.getItem("username");

  const loadGroups = async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/groups");
      const data = await res.json();
      setGroups(data);
    } catch (err) {
      setError("Hiba történt a csoportok betöltése közben.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGroups();
  }, []);

  const handleCreateGroup = async () => {
    if (!name.trim() || !token) return;
    setLoading(true);
    setError(null);

    try {
      const res = await apiFetch("/groups", {
        method: "POST",
        headers: buildAuthHeaders({
          "Content-Type": "application/json",
        }, token),
        body: JSON.stringify({ name, description }),
      });

      if (!res.ok) throw new Error(await readErrorMessage(res, "Nem sikerült létrehozni a csoportot."));
      setName("");
      setDescription("");
      await loadGroups();
    } catch (err) {
      setError("Nem sikerült létrehozni a csoportot.");
    } finally {
      setLoading(false);
    }
  };

  const handleJoinGroup = async (groupId: string) => {
    if (!token) return;
    try {
      const res = await apiFetch(`/groups/${groupId}/join`, {
        method: "POST",
        headers: buildAuthHeaders({}, token),
      });
      if (!res.ok) throw new Error(await readErrorMessage(res, "Hiba a csatlakozás során."));
      const updatedGroup = await res.json();
      setGroups((current) => current.map((group) => group.id === updatedGroup.id ? updatedGroup : group));
    } catch (err) {
      setError("Hiba a csatlakozás során.");
    }
  };

  const filteredGroups = groups.filter((group) =>
    group.name.toLowerCase().includes(search.toLowerCase()) ||
    (group.description || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex justify-content-center mt-4">
      <div className="w-full md:w-30rem lg:w-30rem">
        <Card className="mb-3 shadow-2">
          <div className="flex justify-content-between align-items-center">
            <h2 className="m-0">Csoportok</h2>
          </div>
          <div className="mt-3 flex flex-column gap-3">
            <InputText
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Csoport keresése..."
              className="w-full"
            />
            <InputText
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Csoport neve"
              className="w-full"
            />
            <InputTextarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Csoport leírása"
              rows={3}
              className="w-full"
            />
            <Button
              label="Csoport létrehozása"
              icon="pi pi-plus"
              onClick={handleCreateGroup}
              loading={loading}
              className="w-full"
            />
            {error && <small className="text-red-500">{error}</small>}
          </div>
        </Card>

        {filteredGroups.length === 0 && !loading ? (
          <Card className="shadow-2">Nincs találat.</Card>
        ) : (
          filteredGroups.map((group) => {
            const isMember = username ? group.members.includes(username) : false;
            return (
              <Card key={group.id} className="mb-3 shadow-2 cursor-pointer" onClick={() => navigate(`/groups/${group.id}`)}>
                <div className="flex justify-content-between align-items-center">
                  <div>
                    <h3 className="m-0">{group.name}</h3>
                    <p className="m-0 text-500">{group.description}</p>
                    <small className="text-500">Létrehozta: {group.createdBy} · {group.members.length} tag</small>
                  </div>
                  {!isMember && (
                    <Button
                      label="Csatlakozás"
                      icon="pi pi-sign-in"
                      onClick={(event) => {
                        event.stopPropagation();
                        handleJoinGroup(group.id);
                      }}
                      className="p-button-sm"
                    />
                  )}
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}

export default GroupsPage;
