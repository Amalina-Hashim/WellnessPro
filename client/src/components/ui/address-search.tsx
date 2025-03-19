import * as React from "react";
import { useCallback, useState } from "react";
import { Command, CommandInput, CommandList, CommandItem, CommandEmpty } from "@/components/ui/command";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface AddressSearchProps {
  onSelect: (address: { address: string; postalCode: string; unitNumber: string }) => void;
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
  const [selectedAddress, setSelectedAddress] = useState<SearchResult | null>(null);
  const [unitNumber, setUnitNumber] = useState("");

  const formatAddress = (result: SearchResult) => {
    const components = [];
    if (result.BLK_NO) components.push(result.BLK_NO);
    if (result.ROAD_NAME) components.push(result.ROAD_NAME);
    if (result.BUILDING && result.BUILDING !== "NIL") components.push(result.BUILDING);
    return components.join(" ");
  };

  const searchAddress = useCallback(async (value: string) => {
    if (!value) {
      setResults([]);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(
        `/api/address-search?query=${encodeURIComponent(value)}`
      );

      if (!response.ok) {
        throw new Error(`Search failed: ${response.status}`);
      }

      const data = await response.json();
      setResults(data.results || []);
    } catch (error) {
      console.error("Address search error:", error);
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return (
    <div className="relative w-full">
      <Command className={cn("relative rounded-lg border shadow-md", className)} shouldFilter={false}>
        <div className="flex items-center border-b px-3">
          <CommandInput
            placeholder="Search address or postal code..."
            value={searchTerm}
            onValueChange={(value) => {
              setSearchTerm(value);
              if (value.length > 0) {
                searchAddress(value);
              }
            }}
            className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
        {isLoading && (
          <div className="absolute inset-x-0 top-0 flex items-center justify-center p-4 bg-background/80">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
        )}
        <CommandList className="max-h-[200px] overflow-y-auto">
          {results.length === 0 && searchTerm && (
            <CommandEmpty>No results found.</CommandEmpty>
          )}
          {results.map((result, index) => {
            const formattedAddress = formatAddress(result);
            const postal = result.POSTAL !== "NIL" ? result.POSTAL : "";
            return (
              <CommandItem
                key={index}
                onSelect={() => {
                  setSelectedAddress(result);
                  setSearchTerm(formattedAddress);
                  setResults([]);
                  onSelect({
                    address: formattedAddress,
                    postalCode: postal,
                    unitNumber
                  });
                }}
                className="px-4 py-2 cursor-pointer hover:bg-accent"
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
      </Command>
    {selectedAddress && (
        <div className="mt-2 space-y-2">
          <div className="flex gap-2">
            <Input
              placeholder="Unit number (e.g. #02-123)"
              value={unitNumber}
              onChange={(e) => {
                setUnitNumber(e.target.value);
                onSelect({
                  address: formatAddress(selectedAddress),
                  postalCode: selectedAddress.POSTAL !== "NIL" ? selectedAddress.POSTAL : "",
                  unitNumber: e.target.value
                });
              }}
              className="w-1/3"
            />
            <Input
              value={selectedAddress.POSTAL !== "NIL" ? selectedAddress.POSTAL : ""}
              readOnly
              className="w-1/3 bg-muted"
            />
          </div>
          <div className="text-sm text-muted-foreground">
            {formatAddress(selectedAddress)}
          </div>
        </div>
      )}
    </div>
  );
}