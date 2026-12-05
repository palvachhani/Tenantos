import { createContext, useContext, useState, type ReactNode } from "react";

export type Role = "Super Admin" | "Organization Admin" | "Employee";
export const ROLES: { name: Role; desc: string }[] = [
  { name: "Super Admin", desc: "Manage the overall platform" },
  { name: "Organization Admin", desc: "Manage their organization" },
  { name: "Employee", desc: "Access permitted organization features" },
];
export type Status = "Active" | "Invited" | "Suspended";
export type Employee = {
  id: string; firstName: string; lastName: string; email: string; phone: string;
  department: string; title: string; role: Role; status: Status; org: string; joined: string;
};
export type Org = { id: string; name: string; industry: string; owner: string; email: string; plan: "Starter" | "Growth" | "Enterprise"; status: "Active" | "Trial" | "Past Due" | "Suspended"; members: number; mrr: number };

const seedEmployees: Employee[] = [
  { id: "e1", firstName: "Aarav", lastName: "Sharma", email: "aarav@fellowtech.io", phone: "+91 98200 11223", department: "Engineering", title: "Tech Lead", role: "Organization Admin", status: "Active", org: "Fellow Technology", joined: "2025-02-11" },
  { id: "e2", firstName: "Priya", lastName: "Nair", email: "priya@fellowtech.io", phone: "+91 98111 44556", department: "Design", title: "Product Designer", role: "Employee", status: "Active", org: "Fellow Technology", joined: "2025-04-03" },
  { id: "e3", firstName: "Rohan", lastName: "Mehta", email: "rohan@fellowtech.io", phone: "+91 99870 22314", department: "Sales", title: "Account Executive", role: "Employee", status: "Invited", org: "Fellow Technology", joined: "2025-11-20" },
  { id: "e4", firstName: "Sneha", lastName: "Iyer", email: "sneha@fellowtech.io", phone: "+91 97650 88120", department: "HR", title: "People Partner", role: "Employee", status: "Active", org: "Fellow Technology", joined: "2024-09-15" },
  { id: "e5", firstName: "Kabir", lastName: "Singh", email: "kabir@fellowtech.io", phone: "+91 90040 55671", department: "Engineering", title: "Backend Engineer", role: "Employee", status: "Suspended", org: "Fellow Technology", joined: "2024-12-01" },
  { id: "e6", firstName: "Ananya", lastName: "Gupta", email: "ananya@fellowtech.io", phone: "+91 93220 76540", department: "Finance", title: "Controller", role: "Organization Admin", status: "Active", org: "Fellow Technology", joined: "2024-06-22" },
];
const seedOrgs: Org[] = [
  { id: "o1", name: "Fellow Technology", industry: "IT Services", owner: "Aarav Sharma", email: "aarav@fellowtech.io", plan: "Growth", status: "Active", members: 42, mrr: 499 },
  { id: "o2", name: "GreenLeaf Logistics", industry: "Logistics", owner: "Maria Garcia", email: "maria@greenleaf.co", plan: "Enterprise", status: "Active", members: 180, mrr: 1999 },
  { id: "o3", name: "Nova Health", industry: "Healthcare", owner: "Robert Chen", email: "robert@novahealth.com", plan: "Starter", status: "Trial", members: 6, mrr: 0 },
  { id: "o4", name: "Sparkle Retail", industry: "Retail", owner: "Emily Davis", email: "emily@sparkle.shop", plan: "Growth", status: "Past Due", members: 25, mrr: 499 },
  { id: "o5", name: "Atlas Finance", industry: "Fintech", owner: "Michael Brown", email: "michael@atlasfin.io", plan: "Enterprise", status: "Active", members: 96, mrr: 1999 },
  { id: "o6", name: "BluePeak Studio", industry: "Media", owner: "Sarah Johnson", email: "sarah@bluepeak.tv", plan: "Starter", status: "Suspended", members: 4, mrr: 0 },
];

type Ctx = {
  role: Role; setRole: (r: Role) => void;
  employees: Employee[]; orgs: Org[];
  addEmployee: (e: Omit<Employee, "id" | "joined" | "org">) => void;
  updateEmployee: (id: string, patch: Partial<Employee>) => void;
  removeEmployee: (id: string) => void;
};
const TenantCtx = createContext<Ctx | null>(null);
let counter = 100;

export function TenantProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>("Organization Admin");
  const [employees, setEmployees] = useState(seedEmployees);
  const value: Ctx = {
    role, setRole, employees, orgs: seedOrgs,
    addEmployee: (e) => setEmployees((l) => [{ ...e, id: `e${++counter}`, org: "Fellow Technology", joined: new Date().toISOString().slice(0, 10) }, ...l]),
    updateEmployee: (id, patch) => setEmployees((l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x))),
    removeEmployee: (id) => setEmployees((l) => l.filter((x) => x.id !== id)),
  };
  return <TenantCtx.Provider value={value}>{children}</TenantCtx.Provider>;
}
export function useTenant() {
  const c = useContext(TenantCtx);
  if (!c) throw new Error("useTenant outside provider");
  return c;
}
export const canManage = (r: Role) => r !== "Employee";
