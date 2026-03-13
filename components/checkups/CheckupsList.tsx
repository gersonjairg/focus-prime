"use client";

import { useEffect, useState, useRef } from "react";
import { Checkup } from "@/types";
import CheckupCard from "./CheckupCard";
import CheckupDetailModal from "./CheckupDetailModal";

export default function CheckupsList({ refresh, onEdit }: { refresh?: number; onEdit: (checkup: Checkup) => void }) {
  const [checkups, setCheckups] = useState<Checkup[]>([]);
  const [loading, setLoading] = useState(true);
  const fetchingRef = useRef(false);
  const lastRefreshRef = useRef<number | undefined>(undefined);
  const [selectedCheckup, setSelectedCheckup] = useState<Checkup | null>(null);

  useEffect(() => {
    // Only fetch if not currently fetching and refresh value changed
    if (!fetchingRef.current && lastRefreshRef.current !== refresh) {
      lastRefreshRef.current = refresh;
      fetchCheckups();
    }
  }, [refresh]);

  const fetchCheckups = async () => {
    if (fetchingRef.current) return;

    fetchingRef.current = true;
    try {
      const res = await fetch("/api/checkups");
      if (res.ok) {
        const data = await res.json();
        setCheckups(data.reverse()); // Most recent first
      }
    } catch (error) {
      console.error("Error fetching checkups:", error);
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  };

  const handleDelete = (id: string) => {
    setCheckups(checkups.filter(c => c.id !== id));
  };

  if (loading) {
    return <div className="text-center py-8 text-gray-400">Cargando checkeos...</div>;
  }

  if (checkups.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No hay checkeos registrados aún
      </div>
    );
  }

  return (
    <>
      <CheckupDetailModal
        checkup={selectedCheckup}
        isOpen={selectedCheckup !== null}
        onClose={() => setSelectedCheckup(null)}
      />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {checkups.map((checkup) => (
          <CheckupCard
            key={checkup.id}
            checkup={checkup}
            onClick={() => setSelectedCheckup(checkup)}
            onEdit={onEdit}
            onDelete={handleDelete}
          />
        ))}
      </div>
    </>
  );
}
