import * as React from "react";
import { useState } from "react";
import { Command, CommandInput, CommandList, CommandItem, CommandEmpty } from "@/components/ui/command";
import { Loader2 } from "lucide-react";

interface AddressSearchProps {
  onSelect: (address: { address: string; postalCode: string }) => void;
  className?: string;
}

interface SearchResult {
  SEARCHVAL: string;
  BLK_NO: string;
  ROAD_NAME: string;
  BUILDING: string;
  ADDRESS: string;
  POSTAL: string;
}

export function AddressSearch({ onSelect, className }: AddressSearchProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);

  async function searchAddress(value: string) {
    if (!value || value.length < 2) {
      setResults([]);
      return;
    }

    setIsLoading(true);
    try {
      console.log("Making address search request:", value);
      const response = await fetch(
        `/api/address-search?query=${encodeURIComponent(value)}`
      );

      if (!response.ok) {
        throw new Error(`Search failed: ${response.status}`);
      }

      const data = await response.json();
      console.log("Address search response:", data);

      if (data && Array.isArray(data.results)) {
        setResults(data.results);
        setShowResults(true);
      } else {
        console.log("No results found or invalid response format:", data);
        setResults([]);
      }
    } catch (error) {
      console.error("Address search error:", error);
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }

  const handleSearch = React.useCallback(
    (value: string) => {
      setSearchTerm(value);
      searchAddress(value);
    },
    []
  );

  const formatAddress = (result: SearchResult) => {
    const components = [];
    if (result.BLK_NO) components.push(result.BLK_NO);
    if (result.ROAD_NAME) components.push(result.ROAD_NAME);
    if (result.BUILDING && result.BUILDING !== "NIL") components.push(result.BUILDING);
    return components.join(" ");
  };

  return (
    <div className="relative w-full">
      <Command className={`relative ${className}`}>
        <div className="flex items-center border-b px-3">
          <CommandInput
            placeholder="Search address..."
            value={searchTerm}
            onValueChange={handleSearch}
            onFocus={() => setShowResults(true)}
            className="flex h-10 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
        {showResults && (
          <div className="relative">
            {isLoading && (
              <div className="absolute inset-x-0 top-0 flex items-center justify-center p-4 bg-background/80">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
            )}
            <CommandList className="absolute w-full max-h-[200px] overflow-y-auto rounded-md border bg-popover shadow-md mt-1">
              {results.length === 0 && !isLoading && (
                <CommandEmpty className="p-4">No results found.</CommandEmpty>
              )}
              {results.map((result, index) => {
                const formattedAddress = formatAddress(result);
                const postal = result.POSTAL !== "NIL" ? result.POSTAL : "";

                return (
                  <CommandItem
                    key={index}
                    onSelect={() => {
                      onSelect({
                        address: formattedAddress,
                        postalCode: postal
                      });
                      setSearchTerm(formattedAddress);
                      setResults([]);
                      setShowResults(false);
                    }}
                    className="cursor-pointer hover:bg-accent p-2"
                  >
                    <div className="flex flex-col">
                      <span className="font-medium">{formattedAddress}</span>
                      {postal && (
                        <span className="text-sm text-muted-foreground">
                          Singapore {postal}
                        </span>
                      )}
                    </div>
                  </CommandItem>
                );
              })}
            </CommandList>
          </div>
        )}
      </Command>
    </div>
  );
}