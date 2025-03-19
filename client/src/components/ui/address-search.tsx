import * as React from "react";
import { useState } from "react";
import { Command, CommandInput, CommandList, CommandItem } from "@/components/ui/command";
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

      if (data && data.results && Array.isArray(data.results)) {
        setResults(data.results);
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

  return (
    <Command className={className}>
      <CommandInput
        placeholder="Search address..."
        value={searchTerm}
        onValueChange={handleSearch}
      />
      {isLoading && (
        <div className="flex items-center justify-center p-4">
          <Loader2 className="h-4 w-4 animate-spin" />
        </div>
      )}
      <CommandList>
        {results.map((result, index) => {
          const formattedAddress = [
            result.BLK_NO,
            result.ROAD_NAME,
            result.BUILDING
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <CommandItem
              key={index}
              onSelect={() => {
                onSelect({
                  address: formattedAddress,
                  postalCode: result.POSTAL
                });
                setSearchTerm(formattedAddress);
                setResults([]);
              }}
            >
              <div className="flex flex-col">
                <span>{formattedAddress}</span>
                <span className="text-sm text-muted-foreground">
                  Singapore {result.POSTAL}
                </span>
              </div>
            </CommandItem>
          );
        })}
      </CommandList>
    </Command>
  );
}