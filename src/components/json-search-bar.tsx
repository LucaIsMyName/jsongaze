import {
  ChevronDownIcon,
  ChevronUpIcon,
  FilterIcon,
  KeyRoundIcon,
  LayersIcon,
  ListChecksIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  TextIcon,
  XIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import {
  ALL_JSON_SEARCH_TYPES,
  type JsonSearchScope,
  type JsonSearchType,
} from "@/lib/json-search";
import { useViewer } from "@/store";
import { cn } from "@/lib/utils";

const SCOPE_OPTIONS: {
  value: JsonSearchScope;
  label: string;
  icon: typeof KeyRoundIcon;
}[] = [
  { value: "key", label: "Keys", icon: KeyRoundIcon },
  { value: "value", label: "Values", icon: TextIcon },
  { value: "both", label: "Both", icon: LayersIcon },
];

const TYPE_LABELS: Record<JsonSearchType, string> = {
  string: "String",
  number: "Number",
  boolean: "Boolean",
  null: "Null",
  array: "Array",
  object: "Object",
};

function useJsonSearch() {
  const searchDraft = useViewer((state) => state.searchDraft);
  const searchScope = useViewer((state) => state.searchScope);
  const searchTypes = useViewer((state) => state.searchTypes);
  const searchQuery = useViewer((state) => state.searchQuery);
  const matchCount = useViewer((state) => state.matchCount);
  const matchIndex = useViewer((state) => state.matchIndex);
  const matchesOnly = useViewer((state) => state.matchesOnly);
  const setSearchDraft = useViewer((state) => state.setSearchDraft);
  const setSearchScope = useViewer((state) => state.setSearchScope);
  const setSearchTypes = useViewer((state) => state.setSearchTypes);
  const clearSearchDraft = useViewer((state) => state.clearSearchDraft);
  const clearSearchScope = useViewer((state) => state.clearSearchScope);
  const clearSearchTypes = useViewer((state) => state.clearSearchTypes);
  const runSearch = useViewer((state) => state.runSearch);
  const nextMatch = useViewer((state) => state.nextMatch);
  const prevMatch = useViewer((state) => state.prevMatch);
  const setMatchesOnly = useViewer((state) => state.setMatchesOnly);

  const typesSummary =
    searchTypes.length === 0 ||
    searchTypes.length === ALL_JSON_SEARCH_TYPES.length
      ? "All types"
      : `${searchTypes.length} types`;

  const commit = () => {
    const trimmed = searchDraft.trim();
    if (!trimmed) {
      clearSearchDraft();
      return;
    }
    runSearch(trimmed, searchScope, searchTypes);
  };

  const toggleType = (type: JsonSearchType, checked: boolean) => {
    const base =
      searchTypes.length === 0 ? [...ALL_JSON_SEARCH_TYPES] : searchTypes;
    const next = checked
      ? base.includes(type)
        ? base
        : [...base, type]
      : base.filter((t) => t !== type);
    setSearchTypes(next.length === 0 ? [] : next);
  };

  return {
    searchDraft,
    searchScope,
    searchTypes,
    searchQuery,
    matchCount,
    matchIndex,
    matchesOnly,
    setSearchDraft,
    setSearchScope,
    setSearchTypes,
    clearSearchDraft,
    clearSearchScope,
    clearSearchTypes,
    nextMatch,
    prevMatch,
    setMatchesOnly,
    commit,
    toggleType,
    typesSummary,
  };
}

export function JsonSearchBar({ disabled }: { disabled: boolean }) {
  const {
    searchDraft,
    searchScope,
    searchTypes,
    searchQuery,
    matchCount,
    setSearchDraft,
    setSearchScope,
    setSearchTypes,
    clearSearchDraft,
    clearSearchScope,
    clearSearchTypes,
    commit,
    toggleType,
    typesSummary,
  } = useJsonSearch();

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      <div className="relative max-w-md min-w-0 flex-1">
        <Input
          className="pr-8"
          placeholder="Search JSON…"
          disabled={disabled}
          value={searchDraft}
          onChange={(e) => setSearchDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
          }}
        />
        {searchDraft ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={disabled}
            className="absolute top-1/2 right-1 size-6 !-translate-y-1/2"
            aria-label="Clear search"
            onClick={() => clearSearchDraft()}
          >
            <XIcon className="size-3.5" aria-hidden />
          </Button>
        ) : null}
      </div>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            className="shrink-0 gap-1"
          >
            <SlidersHorizontalIcon className="size-4" aria-hidden />
            {SCOPE_OPTIONS.find((o) => o.value === searchScope)?.label ??
              "Both"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-44 p-3" align="start">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">
              Search in
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => clearSearchScope()}
            >
              Clear
            </Button>
          </div>
          <RadioGroup
            value={searchScope}
            onValueChange={(v) => setSearchScope(v as JsonSearchScope)}
          >
            {SCOPE_OPTIONS.map((option) => (
              <div key={option.value} className="flex items-center gap-2 py-1">
                <RadioGroupItem
                  value={option.value}
                  id={`scope-${option.value}`}
                />
                <Label
                  htmlFor={`scope-${option.value}`}
                  className="font-normal"
                >
                  {option.label}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </PopoverContent>
      </Popover>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            className="shrink-0 gap-1"
          >
            <FilterIcon className="size-4" aria-hidden />
            {typesSummary}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-52 p-3" align="start">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">
              Value types
            </p>
            <div className="flex gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => setSearchTypes([...ALL_JSON_SEARCH_TYPES])}
              >
                All
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => clearSearchTypes()}
              >
                Clear
              </Button>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            {ALL_JSON_SEARCH_TYPES.map((type) => (
              <div key={type} className="flex items-center gap-2 py-0.5">
                <Checkbox
                  id={`type-${type}`}
                  checked={
                    searchTypes.length === 0 || searchTypes.includes(type)
                  }
                  onCheckedChange={(checked) =>
                    toggleType(type, checked === true)
                  }
                />
                <Label htmlFor={`type-${type}`} className="font-normal">
                  {TYPE_LABELS[type]}
                </Label>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Empty selection = all types. Applies on Enter.
          </p>
        </PopoverContent>
      </Popover>
      {searchQuery ? (
        <span className="shrink-0 text-xs text-muted-foreground">
          {matchCount} {matchCount === 1 ? "match" : "matches"}
        </span>
      ) : null}
    </div>
  );
}

export function JsonSearchField({
  disabled,
  onCommit,
  compact = false,
}: {
  disabled: boolean;
  onCommit?: () => void;
  compact?: boolean;
}) {
  const {
    searchDraft,
    searchQuery,
    matchCount,
    matchIndex,
    matchesOnly,
    setSearchDraft,
    clearSearchDraft,
    nextMatch,
    prevMatch,
    setMatchesOnly,
    commit,
  } = useJsonSearch();

  const submit = () => {
    commit();
    onCommit?.();
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex">
        <div className="relative min-w-0 flex-1">
          <Input
            className={
              compact
                ? "h-8 pr-8 rounded-tr-none rounded-br-none"
                : "h-11 pr-10 rounded-tr-none rounded-br-none"
            }
            placeholder="Search JSON…"
            disabled={disabled}
            value={searchDraft}
            onChange={(event) => setSearchDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") submit();
            }}
          />
          {searchDraft ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={disabled}
              className="absolute top-1/2 right-1.5 size-8 !-translate-y-1/2"
              aria-label="Clear search"
              onClick={() => clearSearchDraft()}
            >
              <XIcon className="size-4" aria-hidden />
            </Button>
          ) : null}
        </div>
        <Button
          type="button"
          className={
            compact
              ? "h-8 justify-start rounded-tl-none rounded-bl-none "
              : "h-11 px-4 rounded-tl-none rounded-bl-none border"
          }
          disabled={disabled}
          onClick={submit}
        >
          {compact ? <SearchIcon aria-hidden /> : null}
          <span className="sr-only">Search</span>
        </Button>
      </div>
      {searchQuery ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={disabled || matchCount === 0}
              aria-label="Previous match"
              onClick={() => {
                prevMatch();
                onCommit?.();
              }}
            >
              <ChevronUpIcon aria-hidden />
            </Button>
            <span className="min-w-14 text-center text-xs text-muted-foreground tabular-nums">
              {matchCount === 0 ? "0 matches" : `${matchIndex + 1} of ${matchCount}`}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={disabled || matchCount === 0}
              aria-label="Next match"
              onClick={() => {
                nextMatch();
                onCommit?.();
              }}
            >
              <ChevronDownIcon aria-hidden />
            </Button>
          </div>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="matches-only" className="text-xs font-normal">
              Matches only
            </Label>
            <Switch
              id="matches-only"
              size="sm"
              checked={matchesOnly}
              disabled={disabled}
              onCheckedChange={(checked) => setMatchesOnly(checked === true)}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function JsonSearchFilters({
  disabled,
  compact = false,
}: {
  disabled: boolean;
  compact?: boolean;
}) {
  const {
    searchScope,
    searchTypes,
    setSearchScope,
    setSearchTypes,
    clearSearchScope,
    clearSearchTypes,
    toggleType,
  } = useJsonSearch();

  return (
    <div className={disabled ? "pointer-events-none opacity-50" : undefined}>
      <div className="mb-4">
        <div className="mb-1 flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Search in</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 justify-start px-2"
            onClick={() => clearSearchScope()}
          >
            {compact ? <XIcon aria-hidden /> : null}
            Clear
          </Button>
        </div>
        <div className="grid grid-cols-3" role="group" aria-label="Search in">
          {SCOPE_OPTIONS.map((option) => {
            const Icon = option.icon;
            const selected = searchScope === option.value;
            return (
              <Button
                key={option.value}
                type="button"
                variant={selected ? "default" : "outline"}
                aria-pressed={selected}
                className={cn(
                  compact ? "h-8 justify-start" : "h-11",
                  option.label === "Both"
                    ? "rounded-tl-none rounded-bl-none border-l-0"
                    : "",
                  option.label === "Keys"
                    ? "rounded-tr-none rounded-br-none border-r-0"
                    : "",
                  option.label === "Values" ? "rounded-none" : "",
                )}
                onClick={() => setSearchScope(option.value)}
              >
                {compact ? <Icon className="size-3.5" aria-hidden /> : null}
                <span className="text-[11px]">{option.label}</span>
              </Button>
            );
          })}
        </div>
      </div>
      <div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Value types</p>
          <div className="flex gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 justify-start px-2 "
              onClick={() => setSearchTypes([...ALL_JSON_SEARCH_TYPES])}
            >
              {compact ? <ListChecksIcon aria-hidden /> : null}
              All
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 justify-start px-2"
              onClick={() => clearSearchTypes()}
            >
              {compact ? <XIcon aria-hidden /> : null}
              Clear
            </Button>
          </div>
        </div>
        <div className="flex flex-col">
          {ALL_JSON_SEARCH_TYPES.map((type) => (
            <div key={type} className="flex items-center gap-3 py-1.5">
              <Checkbox
                id={`sheet-type-${type}`}
                checked={searchTypes.length === 0 || searchTypes.includes(type)}
                onCheckedChange={(checked) =>
                  toggleType(type, checked === true)
                }
              />
              <Label htmlFor={`sheet-type-${type}`} className="font-normal">
                {TYPE_LABELS[type]}
              </Label>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Applies when you search.
        </p>
      </div>
    </div>
  );
}
