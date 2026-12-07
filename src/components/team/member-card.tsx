"use client";

import { fteLabel, type Fte } from "@/lib/fte";
import { rightToWorkLabel, rightToWorkStatus } from "@/lib/right-to-work";

import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { COUNTRY_NAMES, enumLabel } from "@/lib/utils";
import { formatEmploymentType } from "@/lib/employment-types";

type Member = {
  id: string;
  name: string;
  /** Null for staff looking at a colleague (see /api/team-members). */
  email: string | null;
  role: string;
  memberType: string;
  employmentType: string | null;
  daysWorkedPerWeek: number | null;
  fteRatio: number | null;
  /** Calculated by the API: logged hours for irregular-hours staff. */
  fte?: Fte;
  rightToWorkVerified: boolean | null;
  rightToWorkCheckedOn?: string | null;
  rightToWorkExpiresOn?: string | null;
  isActive?: boolean;
  leftOn?: string | null;
  department?: string | null;
  countryCode: string;
  workCountry: string | null;
  region?: { id: string; name: string; color: string | null; isActive: boolean } | null;
  _count?: { leaveRequests: number };
};

const roleVariant: Record<string, "default" | "outline"> = {
  ADMIN: "default",
  MANAGER: "default",
  MEMBER: "outline",
};

export function MemberCard({
  member,
  regionsEnabled = false,
  showRightToWorkAlerts = false,
  showViewLink = false,
  onEdit,
  onAssignRegion,
}: {
  member: Member;
  regionsEnabled?: boolean;
  showRightToWorkAlerts?: boolean;
  /** Admins and managers can open full employee profiles. */
  showViewLink?: boolean;
  onEdit?: (member: Member) => void;
  onAssignRegion?: (member: Member) => void;
}) {
  const isOut = member._count?.leaveRequests && member._count.leaveRequests > 0;
  // Same rules as reports and the dashboard (src/lib/right-to-work.ts).
  const rtwStatus = rightToWorkStatus({
    verified: member.rightToWorkVerified,
    expiresOn: member.rightToWorkExpiresOn ? new Date(member.rightToWorkExpiresOn) : null,
  });
  const needsRightToWork = member.workCountry === "GB" && rtwStatus !== "checked";
  const isZeroHours = member.employmentType === "ZERO_HOURS";

  return (
    <div className="flex items-center gap-3 rounded-lg border border-line bg-paper p-3 sm:gap-4 sm:p-4">
      <div className="relative">
        <Avatar name={member.name} size="lg" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-semibold text-ink">{member.name}</p>
          <Badge variant={roleVariant[member.role] ?? "outline"}>
            {enumLabel(member.role)}
          </Badge>
          {isOut ? <Badge className="bg-leave-wash text-leave">Off today</Badge> : null}
          {member.memberType !== "EMPLOYEE" && (
            <Badge variant="outline">
              {enumLabel(member.memberType)}
            </Badge>
          )}
        </div>
        {member.email && <p className="text-xs text-stone mt-0.5">{member.email}</p>}
        {regionsEnabled &&
          (member.region ? (
            <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: member.region.color ?? "#9CA3AF" }}
              />
              {member.region.name}
            </p>
          ) : (
            <p className="mt-1 text-xs italic text-stone">No location</p>
          ))}
        <p className="text-xs text-stone mt-0.5">
          Work country:{" "}
          {member.workCountry
            ? COUNTRY_NAMES[member.workCountry] ?? member.workCountry
            : "Not set"}
        </p>
        {member.isActive === false && (
          <p className="text-xs font-medium text-rest">
            Left
            {member.leftOn
              ? ` ${new Date(member.leftOn).toLocaleDateString("en-GB", { timeZone: "UTC" })}`
              : ""}
            {" "}· records kept for 6 years
          </p>
        )}
        {member.isActive !== false && member.leftOn && (
          <p className="text-xs font-medium text-rest">
            Leaving {new Date(member.leftOn).toLocaleDateString("en-GB", { timeZone: "UTC" })}
          </p>
        )}
        {member.employmentType && (
          <p className="text-xs text-stone mt-0.5">
            {formatEmploymentType(member.employmentType)} •{" "}
            {member.fte ? fteLabel(member.fte) : `FTE ${member.fteRatio}`}
          </p>
        )}
        {showRightToWorkAlerts && needsRightToWork && (
          <div
            className={`mt-1 rounded border px-2 py-1 text-xs font-medium ${
              isZeroHours
                ? "border-rest/25 bg-rest-wash text-rest"
                : "border-rest/25 bg-rest-wash text-rest"
            }`}
          >
            <p>
              {rightToWorkLabel(rtwStatus, {
                expiresOn: member.rightToWorkExpiresOn ? new Date(member.rightToWorkExpiresOn) : null,
                checkedOn: member.rightToWorkCheckedOn ? new Date(member.rightToWorkCheckedOn) : null,
              })}
            </p>
            {isZeroHours && (
              <p className="mt-0.5 font-normal">
                Right to work verification is especially important for
                zero-hours and bank staff.
              </p>
            )}
          </div>
        )}
      </div>

      {(showViewLink || onEdit || onAssignRegion) && (
        <div className="flex shrink-0 flex-col gap-1.5">
          {showViewLink && (
            <Link
              href={`/team/${member.id}`}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-brand border border-brand/25 hover:bg-brand-wash transition-colors text-center"
            >
              View
            </Link>
          )}
          {onEdit && (
            <button
              onClick={() => onEdit(member)}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-slate border border-line hover:bg-mist transition-colors"
            >
              Edit
            </button>
          )}
          {onAssignRegion && (
            <button
              onClick={() => onAssignRegion(member)}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-slate border border-line hover:bg-mist transition-colors"
            >
              Location
            </button>
          )}
        </div>
      )}
    </div>
  );
}
