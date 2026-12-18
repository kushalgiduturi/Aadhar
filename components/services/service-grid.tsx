import type { Service } from "@/lib/data/services-schema";
import { ServiceCard } from "./service-card";

type ServiceGridProps = {
  services: Service[];
  categoryLabel: string;
  comingSoonLabel: string;
  comingSoonDescription: string;
  contentLang?: "en";
};

export function ServiceGrid({ services, ...labels }: ServiceGridProps) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
      {services.map((s) => (
        <li key={s.id}>
          <ServiceCard service={s} {...labels} />
        </li>
      ))}
    </ul>
  );
}
