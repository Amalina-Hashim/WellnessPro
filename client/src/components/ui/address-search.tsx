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
      const response = await fetch(
        `https://developers.onemap.sg/commonapi/search?searchVal=${encodeURIComponent(
          value
        )}&returnGeom=N&getAddrDetails=Y&pageNum=1`,
        {
          headers: {
            "Content-Type": "application/json"
          }
        }
      );

      if (!response.ok) {
        throw new Error(`OneMap API error: ${response.status}`);
      }

      const data = await response.json();
      if (data.results && Array.isArray(data.results)) {
        setResults(data.results);
      } else {
        setResults([]);
      }
    } catch (error) {
      console.error("OneMap search error:", error);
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