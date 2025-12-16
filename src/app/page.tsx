"use client";

import { useState, useEffect, useRef } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Download, FileCode2, AlertCircle } from "lucide-react";
import type { ParsedDiagramData } from "@/lib/diagram-parser";
import { parseDiagramText } from "@/lib/diagram-parser";
import { DiagramView } from "@/components/diagram-view";

const initialText = `participant User as "Cutie"
participant API as "Magic Box"
participant DB as "Treasure Chest"

User -> API: Sends a wish
API -> DB: Stores the wish
DB --> API: Confirms storage
API --> User: Wish granted! ✨`;

export default function Home() {
  const [text, setText] = useState(initialText);
  const [debouncedText, setDebouncedText] = useState(initialText);
  const [diagramData, setDiagramData] = useState<ParsedDiagramData | null>(
    null
  );
  const [bgColor, setBgColor] = useState<string>("#FEF9FF");

  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    // This effect runs on the client to get the actual background color from CSS
    if (typeof window !== "undefined") {
      const computedStyle = getComputedStyle(document.body);
      // Fallback to the light theme color if not available
      const bg = getComputedStyle(document.documentElement).getPropertyValue('--background');
      if (bg) {
         setBgColor(`hsl(${bg.trim()})`);
      }
    }
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedText(text);
    }, 300);

    return () => {
      clearTimeout(handler);
    };
  }, [text]);

  useEffect(() => {
    const data = parseDiagramText(debouncedText);
    setDiagramData(data);
  }, [debouncedText]);

  const handleDownload = (format: "svg" | "png") => {
    const svg = svgRef.current;
    if (!svg) return;

    const serializer = new XMLSerializer();
    let source = serializer.serializeToString(svg);

    // Add XML namespace if missing
    if (!source.match(/^<svg[^>]+xmlns="http\:\/\/www\.w3\.org\/2000\/svg"/)) {
      source = source.replace(
        /^<svg/,
        '<svg xmlns="http://www.w3.org/2000/svg"'
      );
    }

    if (format === "svg") {
      const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "diagram.svg";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else if (format === "png") {
      const svgBlob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const PADDING = 40;
        const scale = 2; // For higher resolution
        
        canvas.width = (svg.width.baseVal.value + PADDING * 2) * scale;
        canvas.height = (svg.height.baseVal.value + PADDING * 2) * scale;
        
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        
        ctx.scale(scale, scale);
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, canvas.width/scale, canvas.height/scale);
        ctx.drawImage(img, PADDING, PADDING);
        
        const pngUrl = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = pngUrl;
        a.download = "diagram.png";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(url);
      };
      img.onerror = (e) => {
        console.error("Error loading SVG image for PNG conversion:", e);
        URL.revokeObjectURL(url);
      }
      img.src = url;
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background font-sans text-foreground">
      <header className="flex h-16 items-center border-b px-4 md:px-6">
        <div className="flex items-center gap-2 font-semibold">
          <FileCode2 className="h-6 w-6 text-primary" />
          <span className="text-xl font-headline">Diagrammy</span>
        </div>
      </header>
      <main className="flex-1 p-4 md:p-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="flex flex-col gap-4">
            <Card className="flex-1 animate-in fade-in">
              <CardHeader>
                <CardTitle>Diagram Code</CardTitle>
                <CardDescription>
                  Write simple text to generate a sequence diagram. Try editing the code below.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="h-[calc(100vh-20rem)] min-h-[300px] resize-none font-mono text-sm"
                  placeholder="participant A..."
                />
              </CardContent>
            </Card>
            {diagramData?.errors && diagramData.errors.length > 0 && (
              <Alert variant="destructive" className="animate-in fade-in">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Parsing Error</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc pl-5">
                    {diagramData.errors.map((error, i) => (
                      <li key={i}>{error}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
          </div>

          <Card className="animate-in fade-in" style={{ animationDelay: '100ms' }}>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="space-y-1.5">
                <CardTitle>Preview</CardTitle>
                <CardDescription>
                  This is the generated sequence diagram.
                </CardDescription>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" disabled={!diagramData || diagramData.errors.length > 0}>
                    <Download className="mr-2 h-4 w-4" />
                    Download
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => handleDownload("svg")}>
                    Download as SVG
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleDownload("png")}>
                    Download as PNG
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </CardHeader>
            <CardContent>
              <div className="relative w-full overflow-auto rounded-lg border bg-card p-4">
                {diagramData && diagramData.participants.length > 0 && diagramData.errors.length === 0 ? (
                  <DiagramView
                    participants={diagramData.participants}
                    messages={diagramData.messages}
                    svgRef={svgRef}
                  />
                ) : (
                  <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                    <p>
                      {diagramData && diagramData.errors.length > 0
                        ? "Please fix the errors to see the diagram."
                        : "Start typing to generate a diagram."}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
