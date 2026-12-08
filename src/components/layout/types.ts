export type ShellReminder = {
  id: string;
  title: string;
  vehicleName: string;
  detail: string;
  status: "overdue" | "soon" | "upcoming";
  href: string;
};

export type ShellData = {
  ownerName: string | null;
  demoActive: boolean;
  reminders: ShellReminder[];
  overdueCount: number;
};
