"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ExternalLink,
  ChevronDown,
  ChevronUp,
  CheckCircle,
  AlertTriangle,
  UserRoundPlus,
} from "lucide-react";

type JiraIssue = {
  key: string;
  summary: string;
  status: string;
  priority: string;
  issueType: string;
  url: string;
};

type Teammate = {
  id: string;
  name: string;
};

type CoverageData = {
  connected: boolean;
  userMapped?: boolean;
  issues: JiraIssue[];
  availableTeammates: Teammate[];
};

const priorityColors: Record<string, string> = {
  Highest: "text-short",
  High: "text-rest",
  Medium: "text-rest",
  Low: "text-brand-pressed",
  Lowest: "text-stone",
};

export function CoverageWarning({
  userId,
  startDate,
  endDate,
  canReassign = false,
}: {
  userId: string;
  startDate: string;
  endDate: string;
  canReassign?: boolean;
}) {
  const [data, setData] = useState<CoverageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [reassigning, setReassigning] = useState<string | null>(null);
  const [reassigned, setReassigned] = useState<Set<string>>(new Set());
  const [selectedAssignee, setSelectedAssignee] = useState<Record<string, string>>({});

  useEffect(() => {
    async function fetchCoverage() {
      setLoading(true);
      try {
        const params = new URLSearchParams({ userId, startDate, endDate });
        const res = await fetch(`/api/jira/coverage?${params}`);
        if (res.ok) {
          const result = await res.json();
          setData(result);
          if (result.issues?.length > 0) setExpanded(true);
        }
      } catch {
        // Silently fail
      }
      setLoading(false);
    }

    if (userId && startDate && endDate) {
      fetchCoverage();
    }
  }, [userId, startDate, endDate]);

  // Nothing shows while it checks: most teams don't use Jira, and a
  // "checking" line would appear for them on every booking.
  if (loading || !data?.connected) return null;
  if (data.userMapped === false) return null;

  const openIssues = data.issues.filter((i) => !reassigned.has(i.key));

  async function handleReassign(issueKey: string) {
    const newAssigneeUserId = selectedAssignee[issueKey];
    if (!newAssigneeUserId) return;

    setReassigning(issueKey);
    try {
      const res = await fetch("/api/jira/reassign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ issueKey, newAssigneeUserId }),
      });
      if (res.ok) {
        setReassigned((prev) => new Set([...prev, issueKey]));
      }
    } catch {
      // Silently fail
    }
    setReassigning(null);
  }

  if (data.issues.length === 0) {
    return (
      <div className="rounded-lg border border-available/25 bg-available-wash p-3">
        <div className="flex items-center gap-2 text-xs text-available">
          <CheckCircle size={14} />
          No open Jira issues, so coverage looks good
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-rest/25 bg-rest-wash">
      <button
        type="button"
        className="flex w-full items-center justify-between px-3 py-2.5"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-2 text-xs font-medium text-rest">
          <AlertTriangle size={14} />
          {openIssues.length} open Jira issue{openIssues.length !== 1 ? "s" : ""} assigned
          {reassigned.size > 0 && (
            <Badge variant="success">
              {reassigned.size} reassigned
            </Badge>
          )}
        </div>
        {expanded ? <ChevronUp size={14} className="text-rest" /> : <ChevronDown size={14} className="text-rest" />}
      </button>

      {expanded && (
        <div className="border-t border-rest/25 px-3 py-2 space-y-2">
          {data.issues.map((issue) => {
            const isReassigned = reassigned.has(issue.key);
            return (
              <div
                key={issue.key}
                className={`rounded border bg-paper p-2.5 text-xs ${isReassigned ? "border-available/25 opacity-60" : "border-line"}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <a
                        href={issue.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono font-medium text-brand hover:text-brand flex items-center gap-0.5"
                      >
                        {issue.key}
                        <ExternalLink size={10} />
                      </a>
                      <span className={`font-medium ${priorityColors[issue.priority] ?? "text-stone"}`}>
                        {issue.priority}
                      </span>
                      <Badge variant="outline">{issue.status}</Badge>
                    </div>
                    <p className="mt-0.5 text-slate truncate">{issue.summary}</p>
                  </div>
                  {isReassigned && (
                    <Badge variant="success" className=" shrink-0">Reassigned</Badge>
                  )}
                </div>

                {canReassign && !isReassigned && data.availableTeammates.length > 0 && (
                  <div className="mt-2 flex items-center gap-2">
                    <UserRoundPlus size={12} className="text-stone shrink-0" />
                    <select
                      className="flex-1 rounded border border-line px-2 py-1 text-xs text-slate focus:outline-none focus:ring-1 focus:ring-brand"
                      value={selectedAssignee[issue.key] ?? ""}
                      onChange={(e) =>
                        setSelectedAssignee((prev) => ({
                          ...prev,
                          [issue.key]: e.target.value,
                        }))
                      }
                    >
                      <option value="">Reassign to...</option>
                      {data.availableTeammates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      size="sm"
                      disabled={!selectedAssignee[issue.key] || reassigning === issue.key}
                      onClick={() => handleReassign(issue.key)}
                      className="text-xs px-2 py-1 h-auto"
                    >
                      {reassigning === issue.key ? "..." : "Reassign"}
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
