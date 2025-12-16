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
import { Download, FileCode2, AlertCircle, BookOpen } from "lucide-react";
import type { ParsedDiagramData } from "@/lib/diagram-parser";
import { parseDiagramText } from "@/lib/diagram-parser";
import { DiagramView } from "@/components/diagram-view";
import { examples } from "@/lib/examples";

const initialText = `participant Bun as "🐰"
participant Bear as "🐻"

Bun -> Bear: Want to get boba?
activate Bear
Bear -> Bear: Thinks about it...
deactivate Bear
Bear --> Bun: Yes! Let's go!`;

export default function Home() {
  const [text, setText] = useState(initialText);
  const [debouncedText, setDebouncedText] = useState(initialText);
  const [diagramData, setDiagramData] = useState<ParsedDiagramData>(
    () => parseDiagramText(initialText)
  );
  
  const svgRef = useRef<SVGSVGElement>(null);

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

  const getCSSRules = () => {
    const styleSheets = Array.from(document.styleSheets).filter(
      (sheet) => sheet.href === null || sheet.href.startsWith(window.location.origin)
    );
  
    let css = "";
    for (const sheet of styleSheets) {
      try {
        if (sheet.cssRules) {
          for (const rule of Array.from(sheet.cssRules)) {
            css += rule.cssText + '\n';
          }
        }
      } catch (e) {
        console.warn("Could not read CSS rules from stylesheet", e);
      }
    }
    return css;
  }

  const handleDownload = (format: "svg" | "png") => {
    const svg = svgRef.current;
    if (!svg) return;

    // Create a clone to avoid modifying the original SVG
    const svgClone = svg.cloneNode(true) as SVGSVGElement;

    // Create a style element and append CSS rules
    const style = document.createElement('style');
    style.textContent = `@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap'); \n ${getCSSRules()}`;
    
    const defs = svgClone.querySelector('defs') || document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    svgClone.insertBefore(defs, svgClone.firstChild);
    defs.appendChild(style);


    const serializer = new XMLSerializer();
    let source = serializer.serializeToString(svgClone);

    // Add XML namespace if missing
    if (!source.match(/^<svg[^>]+xmlns="http\:\/\/www\.w3\.org\/2000\/svg"/)) {
      source = source.replace(
        /^<svg/,
        '<svg xmlns="http://www.w3.org/2000/svg"'
      );
    }
    
    const bgColor = "hsl(40 33% 96%)";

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
      // Use a data URL to ensure styles and fonts are loaded
      const svgDataUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(source);

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const PADDING = 40;
        const scale = 3; 
        
        const svgBounds = svg.getBBox();
        canvas.width = (svgBounds.width + PADDING * 2) * scale;
        canvas.height = (svgBounds.height + PADDING * 2) * scale;
        
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        
        ctx.scale(scale, scale);
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, canvas.width / scale, canvas.height / scale);
        
        ctx.drawImage(img, PADDING - svgBounds.x, PADDING - svgBounds.y);
        
        const pngUrl = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = pngUrl;
        a.download = "diagram.png";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(svgDataUrl);
      };
      img.onerror = (e) => {
        console.error("Error loading SVG image for PNG conversion:", e);
        URL.revokeObjectURL(svgDataUrl);
      }
      img.src = svgDataUrl;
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
                  Write simple text to generate a sequence diagram. Try an example or edit the code below.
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
              <div className="flex items-center gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline">
                      <BookOpen className="mr-2 h-4 w-4" />
                      Examples
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {examples.map((example) => (
                      <DropdownMenuItem key={example.name} onClick={() => setText(example.code)}>
                        {example.name}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>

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
              </div>
            </CardHeader>
            <CardContent>
              <div className="relative w-full overflow-auto rounded-lg border bg-card p-4">
                {diagramData && diagramData.participants.length > 0 && diagramData.errors.length === 0 ? (
                  <DiagramView
                    participants={diagramData.participants}
                    events={diagramData.events}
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
