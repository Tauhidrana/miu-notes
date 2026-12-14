# Graph Report - miu-notes  (2026-12-14)

## Corpus Check
- 117 files · ~533,113 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 185 file(s) not represented in the graph (top: .bcmap 168, .pfb 10, (none) 2)

## Summary
- 4082 nodes · 10528 edges · 178 communities (96 shown, 82 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 60 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `72fffe0d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- actions.ts
- edit-note-form.tsx
- MIU Notes — agent guide
- app/layout.tsx
- dependencies
- devDependencies
- compilerOptions
- constants.ts
- cn
- next
- global-search.tsx
- createClientServer
- MIU Notes
- test-note-flow.mjs
- test-upload-lifecycle.mjs
- pdf.worker.min.mjs
- test-session.mjs
- PartialEvaluator
- OptionObject
- .getOperatorList
- sa
- test-typed-subject.mjs
- ContentObject
- check-tamper.mjs
- Stream
- Area
- screenshot.mjs
- Commands
- test-note-lifecycle.mjs
- opencode.json
- .has
- check-overflow.mjs
- FlateStream
- AlternateCS
- verify-routes.mjs
- sw.js
- vercel.json
- configure-supabase-auth.mjs
- XFAObjectArray
- MathClamp
- not-found-page/page.tsx
- FontSelector
- Template
- CFF
- DeviceCmykCS
- ExData
- Intersector
- PageArea
- B
- Border
- CalGrayCS
- DeviceGrayCS
- GlobalColorSpaceCache
- Linear
- Margin
- Occur
- Overflow
- ConfigNamespace
- StringObject
- .toString
- LocaleSetNamespace
- TemplateNamespace
- template_Pattern
- PDFEditor
- ExclGroup
- stringToBytes
- .push
- Option01
- getStringOption
- .getBytes
- .success
- XFAObject
- .getTextContent
- IntegerObject
- XhtmlObject
- shadow
- unreachable
- Solid
- Value
- Stipple
- .get
- .getObj
- parseCMap
- .process
- Util
- TimeSlotManager
- PsWasmCompiler
- FormatError
- PDFDocument
- ColorSpace
- CFFCompiler
- CMap
- ButtonWidgetAnnotation
- .create
- assert
- .checkAndRepair
- .fallbackToSystemFont
- Parser
- .extractCidKeyedFontProgram
- Bind
- .write
- find
- BasePDFStream
- Dict
- Binder
- LabCS
- .constructor
- MessageHandler
- .getUint16
- .add
- BaseLocalCache
- WasmImage
- Builder
- Certificates
- Jbig2Stream
- SimpleDOMNode
- Comb
- .constructPostScript
- ChunkedStream
- DeviceRgbCS
- XMLParserBase
- Connect
- t
- .wrap
- CharCodeMap
- Encodings
- .constructor
- setupDoc
- GlobalImageCache
- EncryptData
- XmlObject
- ChunkedStreamManager
- TextMeasure
- generate-logo-assets.mjs
- EncryptionMethods
- ImageResizer
- Keep
- Font
- SingleIntersector
- JpegImage
- NullOptimizer
- CalRGBCS
- CFFDict
- PasswordEdit
- JpegStream
- BasePDFStreamReader
- Color
- Datasets
- Signature
- XFAFactory
- XFAAttribute
- Signing
- package.json
- calculateSHA256
- SubjectDNs
- lexer_Lexer
- .parse
- WorkerTask
- BaseShading
- SimpleGlyph
- template_Font
- MetadataParser
- CFFStrings
- TextState
- XFAParser
- AnnotationBorderStyle
- xdp_Xdp
- Br
- Root
- PSStackBasedInterpreter
- signature_Signature
- Stylesheet
- Traverse
- ImageEdit
- BasePdfManager
- EvalState
- InfoUtils
- Name

## God Nodes (most connected - your core abstractions)
1. `XFAObject` - 207 edges
2. `warn()` - 175 edges
3. `ConfigNamespace` - 141 edges
4. `TemplateNamespace` - 115 edges
5. `shadow()` - 107 edges
6. `FormatError` - 90 edges
7. `getStringOption()` - 85 edges
8. `XFAObjectArray` - 66 edges
9. `next` - 54 edges
10. `Catalog` - 53 edges

## Surprising Connections (you probably didn't know these)
- `Deployment` --references--> `main()`  [INFERRED]
  AGENTS.md → scripts/test-typed-subject.mjs
- `Brand assets` --references--> `Logo()`  [INFERRED]
  AGENTS.md → src/components/ui/logo.tsx
- `Brand assets` --references--> `LogoLink()`  [INFERRED]
  AGENTS.md → src/components/ui/logo.tsx
- `togglePublish()` --calls--> `setNotePublished()`  [EXTRACTED]
  src/components/admin/edit-note-form.tsx → src/app/admin/actions.ts
- `signIn()` --calls--> `createTestSession()`  [EXTRACTED]
  scripts/screenshot.mjs → scripts/lib/test-session.mjs

## Import Cycles
- None detected.

## Communities (178 total, 82 thin omitted)

### Community 0 - "actions.ts"
Cohesion: 0.11
Nodes (47): AdminAuthError, createDepartment(), createNote(), createSubject(), deleteDepartment(), deleteNote(), deleteSubject(), DepartmentInput (+39 more)

### Community 1 - "edit-note-form.tsx"
Cohesion: 0.14
Nodes (27): AdminNewNotePage(), instant, metadata, AddNoteForm(), acceptFile(), runUpload(), submit(), StepHeading() (+19 more)

### Community 2 - "MIU Notes — agent guide"
Cohesion: 0.12
Nodes (15): Brand rules, Deployment, Design system, Folder structure, graphify, Grid tracks, MIU Notes — agent guide, Next.js upgrade reminders (+7 more)

### Community 3 - "app/layout.tsx"
Cohesion: 0.15
Nodes (15): metadata, RootLayout(), viewport, ServiceWorkerRegistrar(), syncThemeColor(), systemTheme(), Theme, THEME_COLORS (+7 more)

### Community 4 - "dependencies"
Cohesion: 0.15
Nodes (13): dependencies, class-variance-authority, clsx, lucide-react, next, pdfjs-dist, @radix-ui/react-dialog, @radix-ui/react-slot (+5 more)

### Community 5 - "devDependencies"
Cohesion: 0.17
Nodes (12): devDependencies, eslint, eslint-config-next, lighthouse, playwright, sharp, tailwindcss, @tailwindcss/turbopack (+4 more)

### Community 6 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 7 - "constants.ts"
Cohesion: 0.09
Nodes (30): EditNotePage(), instant, metadata, PageProps, GET(), instant, NotePage(), PageProps (+22 more)

### Community 8 - "cn"
Cohesion: 0.08
Nodes (54): DepartmentsPage(), instant, metadata, DepartmentNoteCount(), DepartmentPage(), generateMetadata(), instant, PageProps (+46 more)

### Community 9 - "next"
Cohesion: 0.06
Nodes (47): Brand assets, nextConfig, class-variance-authority, lucide-react, next, react, requestPasswordReset(), signIn() (+39 more)

### Community 10 - "global-search.tsx"
Cohesion: 0.15
Nodes (12): instant, metadata, PageProps, SearchPage(), EMPTY_RECENT, GlobalSearch(), notifyRecentChanged(), readRecentSearches() (+4 more)

### Community 11 - "createClientServer"
Cohesion: 0.08
Nodes (33): @supabase/ssr, AdminDepartmentsPage(), instant, metadata, AdminNotesPage(), instant, metadata, PageProps (+25 more)

### Community 12 - "MIU Notes"
Cohesion: 0.10
Nodes (20): 1. Install dependencies, 2. Configure the environment, 3. Apply the database migrations, 4. Create the first admin, 5. Run the development server, Adding notes, Branding, Features (+12 more)

### Community 13 - "test-note-flow.mjs"
Cohesion: 0.12
Nodes (12): createDisposableUser(), callAction(), cleanupNotes, cleanupObjects, cleanupSubjects, discoverActionId(), env, findActionIds() (+4 more)

### Community 14 - "test-upload-lifecycle.mjs"
Cohesion: 0.12
Nodes (9): deleteUserById(), actionBody, cleanupPaths, created, env, largeBody, mediumBody, noteRow (+1 more)

### Community 15 - "pdf.worker.min.mjs"
Cohesion: 0.01
Nodes (172): a, Aa, af, al, an, ar, as, ba (+164 more)

### Community 16 - "test-session.mjs"
Cohesion: 0.07
Nodes (24): adminJwtHeaders, env, serviceHeaders, adminHeaders, env, probes, adminHeaders, [email, password] (+16 more)

### Community 17 - "PartialEvaluator"
Cohesion: 0.15
Nodes (10): adjustWidths(), Bn, getStandardFontName(), getXfaFontDict(), getXfaFontName(), ir, isKnownFontName(), normalizeFontName() (+2 more)

### Community 18 - "OptionObject"
Cohesion: 0.02
Nodes (36): ADBE_JSConsole, ADBE_JSDebugger, Attributes, AutoSave, config_Validate, Conformance, Destination, DigestMethod (+28 more)

### Community 19 - ".getOperatorList"
Cohesion: 0.05
Nodes (21): addCachedImageOps(), argIsDict(), CheckedOperatorList, DummyShading, getColorConversionBatchSize(), getTilingPatternIR(), getTransformMatrix(), IccColorSpace (+13 more)

### Community 20 - "sa"
Cohesion: 0.11
Nodes (9): AbortException, DNLMarkerError, EOIMarkerError, InvalidPDFException, JpxError, ParserEOFException, ResponseException, sa (+1 more)

### Community 21 - "test-typed-subject.mjs"
Cohesion: 0.22
Nodes (9): Deployment, Local environment, check(), [email, password], env, main(), publicClient, purgeProbes() (+1 more)

### Community 22 - "ContentObject"
Cohesion: 0.02
Nodes (22): AlwaysEmbed, BehaviorOverride, BooleanElement, ContentObject, DateElement, DateTime, Decimal, DefaultTypeface (+14 more)

### Community 23 - "check-tamper.mjs"
Cohesion: 0.33
Nodes (6): adminHeaders, adminJwtHeaders, anonHeaders, env, rest(), snapshot()

### Community 25 - "Area"
Cohesion: 0.14
Nodes (3): Area, getContainedChildren(), SubformSet

### Community 26 - "screenshot.mjs"
Cohesion: 0.12
Nodes (11): lighthouse, outDir, ADMIN_ROUTES, outDir, PUBLIC_ROUTES, signIn(), WIDTHS, auth (+3 more)

### Community 28 - "test-note-lifecycle.mjs"
Cohesion: 0.33
Nodes (3): adminHeaders, anonHeaders, env

### Community 30 - ".has"
Cohesion: 0.07
Nodes (18): addPageDict(), parseNestedOrder(), parseOnOff(), parseOrder(), appendIfJavaScriptDict(), _collectAction(), _collectJS(), fetchRemoteDest() (+10 more)

### Community 31 - "check-overflow.mjs"
Cohesion: 0.18
Nodes (8): pdfjs-dist, playwright, ADMIN_ROUTES, ROUTES, WIDTHS, PdfPageCanvas(), draw(), load()

### Community 37 - "configure-supabase-auth.mjs"
Cohesion: 0.40
Nodes (3): redirectList, redirectUrls, token

### Community 38 - "XFAObjectArray"
Cohesion: 0.02
Nodes (35): Acrobat, Agent, CalendarSymbols, Common, Config, config_FontInfo, ConnectionSet, Data (+27 more)

### Community 39 - "MathClamp"
Cohesion: 0.29
Nodes (4): convertBlackAndWhiteToRGBA(), convertToRGBA(), IndexedCS, MathClamp()

### Community 40 - "not-found-page/page.tsx"
Cohesion: 0.39
Nodes (5): NotFound(), instant, metadata, NoteNotFoundRoute(), NotFoundScreen()

### Community 57 - "ConfigNamespace"
Cohesion: 0.02
Nodes (28): Acrobat7, Cache, Compression, config_Encryption, config_Message, config_Script, config_Template, ConfigNamespace (+20 more)

### Community 58 - "StringObject"
Cohesion: 0.02
Nodes (37): Amd, Base, Certificate, config_Picture, connection_set_Uri, ConnectionSetNamespace, Creator, EffectiveInputPolicy (+29 more)

### Community 59 - ".toString"
Cohesion: 0.07
Nodes (14): computeIDs(), DocumentData, escapePDFName(), getIndexes(), getSizeInBytes(), incrementalUpdate(), MurmurHash3_64, Ref (+6 more)

### Community 60 - "LocaleSetNamespace"
Cohesion: 0.05
Nodes (13): CurrencySymbol, DatePattern, DateTimeSymbols, Day, Era, locale_set_Locale, LocaleSetNamespace, Meridiem (+5 more)

### Community 61 - "TemplateNamespace"
Cohesion: 0.02
Nodes (30): AppearanceFilter, Arc, Assist, Barcode, BindItems, Break, BreakAfter, BreakBefore (+22 more)

### Community 63 - "PDFEditor"
Cohesion: 0.09
Nodes (3): PageData, PDFEditor, writeObject()

### Community 64 - "ExclGroup"
Cohesion: 0.10
Nodes (6): addHTML(), createLine(), ExclGroup, flushHTML(), getAvailableSpace(), Subform

### Community 65 - "stringToBytes"
Cohesion: 0.05
Nodes (25): AES128Cipher, AES256Cipher, AESBaseCipher, ARCFourCipher, calculateMD5(), calculateSHA384(), calculateSHA512(), ch() (+17 more)

### Community 66 - ".push"
Cohesion: 0.06
Nodes (18): addChildren(), AnnotationFactory, AppearanceStreamEvaluator, addPageError(), createDataNode(), DefaultAppearanceEvaluator, encodeToXmlString(), generateFont() (+10 more)

### Community 67 - "Option01"
Cohesion: 0.03
Nodes (20): AddSilentPrint, AddViewerPreferences, Change, CompressLogicalStructure, config_Encrypt, ContentCopy, DocumentAssembly, Embed (+12 more)

### Community 68 - "getStringOption"
Cohesion: 0.08
Nodes (11): Filter, getFloat(), getInteger(), getKeyword(), getMeasurement(), getRatio(), getRelevant(), getStringOption() (+3 more)

### Community 69 - ".getBytes"
Cohesion: 0.06
Nodes (10): Ascii85Stream, AsciiHexStream, DecodeStream, DecryptStream, JpxStream, LZWStream, NullStream, PredictorStream (+2 more)

### Community 70 - ".success"
Cohesion: 0.08
Nodes (31): applyAssist(), ariaLabel(), CheckButton, checkDimensions(), ChoiceList, computeBbox(), Corner, createWrapper() (+23 more)

### Community 71 - "XFAObject"
Cohesion: 0.02
Nodes (20): BatchOutput, Bookend, Compress, config_Area, CurrencySymbols, Encrypt, Equate, Fill (+12 more)

### Community 72 - ".getTextContent"
Cohesion: 0.24
Nodes (15): addFakeSpaces(), appendEOL(), applyInverseRotation(), buildTextContentItem(), closePendingMarkedContentItems(), compareWithLastPosition(), ensureTextContentItem(), flushTextContentItem() (+7 more)

### Community 73 - "IntegerObject"
Cohesion: 0.05
Nodes (13): AdjustData, AdobeExtensionLevel, CompressObjectStream, Copies, CurrentPage, IntegerObject, Level, MsgId (+5 more)

### Community 74 - "XhtmlObject"
Cohesion: 0.06
Nodes (11): Body, Html, Li, ol, P, Span, Sub, Sup (+3 more)

### Community 75 - "shadow"
Cohesion: 0.05
Nodes (12): Catalog, CmykICCBasedCS, collectActions(), ColorSpaceUtils, createValidAbsoluteUrl(), decodeString(), FeatureTest, sanitizeTTProgram() (+4 more)

### Community 76 - "unreachable"
Cohesion: 0.08
Nodes (8): BasePDFStreamRangeReader, BaseStream, bytesToString(), getFontFileType(), isTrueTypeCollectionFile(), Pattern, PatternCS, unreachable()

### Community 78 - "Value"
Cohesion: 0.09
Nodes (6): Caption, Draw, Field, Image, _setValue(), Value

### Community 80 - ".get"
Cohesion: 0.06
Nodes (11): Annotation, fetchDest(), FileAttachmentAnnotation, FileSpec, getRgbColor(), getSoundFormat(), getInt(), MediaAnnotation (+3 more)

### Community 81 - ".getObj"
Cohesion: 0.11
Nodes (4): Lexer, toHexDigit(), XRef, XRefEntryException

### Community 82 - "parseCMap"
Cohesion: 0.30
Nodes (13): expectInt(), expectString(), extendCMap(), isCmd(), parseBfChar(), parseBfRange(), parseCidChar(), parseCidRange() (+5 more)

### Community 83 - ".process"
Cohesion: 0.11
Nodes (8): addHex(), BinaryCMapReader, BinaryCMapStream, createBuiltInCMap(), hexToInt(), hexToStr(), IdentityCMap, incHex()

### Community 86 - "PsWasmCompiler"
Cohesion: 0.07
Nodes (19): ast_Parser, encodeASCIIString(), PsBinaryNode, PsBlock, PsConstNode, PsIf, PsIfElse, PsJsCompiler (+11 more)

### Community 87 - "FormatError"
Cohesion: 0.13
Nodes (8): CFFEncoding, CFFFDSelect, CFFParser, parseOperand(), FormatError, looksLikeUnsigned16BitNegative(), recoverSigned16BitBBox(), removeCharStringBytes()

### Community 88 - "PDFDocument"
Cohesion: 0.08
Nodes (4): handleSetFont(), PDFDocument, validateCSSFont(), XRefParseException

### Community 90 - "CFFCompiler"
Cohesion: 0.14
Nodes (3): CFFCompiler, CFFIndex, CFFOffsetTracker

### Community 92 - "ButtonWidgetAnnotation"
Cohesion: 0.14
Nodes (5): ButtonWidgetAnnotation, ChoiceWidgetAnnotation, deepCompare(), getInheritableProperty(), isRefsEqual()

### Community 93 - ".create"
Cohesion: 0.06
Nodes (22): CaretAnnotation, CircleAnnotation, FreeTextAnnotation, getModificationDate(), getPdfColorArray(), getQuadPoints(), HighlightAnnotation, LineAnnotation (+14 more)

### Community 94 - "assert"
Cohesion: 0.16
Nodes (6): assert(), PDFImage, sumOpaqueRow(), sumPreblendedRow(), sumTransparentRow(), toRomanNumerals()

### Community 95 - ".checkAndRepair"
Cohesion: 0.13
Nodes (17): adjustMapping(), createCmapTable(), createNameTable(), createOS2Table(), createPostscriptName(), createPostTable(), DataBuilder, readTableEntry() (+9 more)

### Community 96 - ".fallbackToSystemFont"
Cohesion: 0.14
Nodes (13): applyStandardFontGlyphMap(), buildMapping(), buildToFontChar(), cn, en, fs, getEncoding(), getUnicodeForGlyph() (+5 more)

### Community 97 - "Parser"
Cohesion: 0.15
Nodes (4): Cmd, EvaluatorPreprocessor, Parser, rememberToken()

### Community 98 - ".extractCidKeyedFontProgram"
Cohesion: 0.20
Nodes (7): decrypt(), findBlock(), isHexDigit(), isSpecial(), isWhiteSpace(), Type1CharString, Type1Parser

### Community 100 - ".write"
Cohesion: 0.12
Nodes (4): CompositeGlyph, GlyfTable, Glyph, GlyphHeader

### Community 101 - "find"
Cohesion: 0.14
Nodes (9): find(), FontFinder, getCurrentPara(), makeObj(), PageSet, selectFont(), serializeFontFamily(), setFontFamily() (+1 more)

### Community 102 - "BasePDFStream"
Cohesion: 0.20
Nodes (3): BasePDFStream, PDFWorkerStream, PDFWorkerStreamRangeReader

### Community 103 - "Dict"
Cohesion: 0.06
Nodes (21): clearGlobalCaches(), codePointIter(), createImage(), createImageDict(), createPNGLikeImage(), createRawImage(), Dict, ErrorFont (+13 more)

### Community 104 - "Binder"
Cohesion: 0.21
Nodes (5): Binder, createText(), DataHandler, makeMap(), searchNode()

### Community 106 - ".constructor"
Cohesion: 0.25
Nodes (3): getB(), MeshShading, MeshStreamReader

### Community 107 - "MessageHandler"
Cohesion: 0.22
Nodes (3): MessageHandler, WorkerMessageHandler, wrapReason()

### Community 108 - ".getUint16"
Cohesion: 0.22
Nodes (14): decodeScan(), decodeHuffman(), readBit(), receive(), receiveAndExtend(), findNextFileMarker(), readNameTable(), readOpenTypeHeader() (+6 more)

### Community 109 - ".add"
Cohesion: 0.10
Nodes (16): compileCharString(), bezierCurveTo(), lineTo(), moveTo(), CompiledFont, compileGlyf(), lineTo(), moveTo() (+8 more)

### Community 110 - "BaseLocalCache"
Cohesion: 0.12
Nodes (6): BaseLocalCache, LocalColorSpaceCache, LocalGStateCache, LocalImageCache, LocalTilingPatternCache, RegionalImageCache

### Community 111 - "WasmImage"
Cohesion: 0.10
Nodes (6): fetchBinaryData(), JBig2CCITTFaxImage, Jbig2Error, JpxImage, PDFWorkerStreamReader, WasmImage

### Community 112 - "Builder"
Cohesion: 0.15
Nodes (4): Builder, Empty, n, UnknownNamespace

### Community 115 - "SimpleDOMNode"
Cohesion: 0.14
Nodes (3): DatasetXMLParser, SimpleDOMNode, SimpleXMLParser

### Community 117 - ".constructPostScript"
Cohesion: 0.32
Nodes (6): buildPostScriptWasmFunction(), interpolate(), parsePostScriptFunction(), PDFFunction, setArity(), toNumberArray()

### Community 122 - "t"
Cohesion: 0.14
Nodes (16): buildComponentData(), decodeBlock(), decodeMcu(), Ga(), receiveInstance(), getBlockBufferOffset(), getUint8ArrayMemory0(), passArray8ToWasm0() (+8 more)

### Community 123 - ".wrap"
Cohesion: 0.21
Nodes (3): CFFCharset, CFFHeader, Type1Font

### Community 124 - "CharCodeMap"
Cohesion: 0.10
Nodes (5): amendFallbackToUnicode(), CharCodeMap, CMapFactory, IdentityToUnicodeMap, ToUnicodeMap

### Community 127 - "setupDoc"
Cohesion: 0.21
Nodes (7): fetchSync(), NetworkPdfManager, ensureNotTerminated(), setupDoc(), onFailure(), onSuccess(), pdfManagerReady()

### Community 132 - "TextMeasure"
Cohesion: 0.23
Nodes (3): I, layoutText(), TextMeasure

### Community 133 - "generate-logo-assets.mjs"
Cohesion: 0.12
Nodes (9): sharp, BOUNDS, brand, BRAND_BLUE, FULL, PAPER, root, source (+1 more)

### Community 137 - "Font"
Cohesion: 0.19
Nodes (5): convertCidString(), Font, fonts_Glyph, un, yn

### Community 142 - "CFFDict"
Cohesion: 0.24
Nodes (3): CFFDict, CFFPrivateDict, CFFTopDict

### Community 147 - "Datasets"
Cohesion: 0.20
Nodes (3): Datasets, datasets_Data, DatasetsNamespace

### Community 152 - "package.json"
Cohesion: 0.08
Nodes (23): eslintConfig, name, private, scripts, build, dev, lint, start (+15 more)

### Community 153 - "calculateSHA256"
Cohesion: 0.31
Nodes (8): calculate_sha256_ch(), calculate_sha256_littleSigma(), calculate_sha256_littleSigmaPrime(), calculate_sha256_maj(), calculate_sha256_sigma(), calculate_sha256_sigmaPrime(), calculateSHA256(), rotr()

### Community 156 - ".parse"
Cohesion: 0.17
Nodes (3): CFFFont, FontRendererFactory, parseCff()

### Community 157 - "WorkerTask"
Cohesion: 0.21
Nodes (5): finishWorkerTask(), getPassword(), loadDocument(), startWorkerTask(), WorkerTask

### Community 158 - "BaseShading"
Cohesion: 0.25
Nodes (4): BaseShading, buildMeshVertexData(), FunctionBasedShading, RadialAxialShading

## Knowledge Gaps
- **378 isolated node(s):** `eslintConfig`, `nextConfig`, `$schema`, `plugins`, `name` (+373 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1108 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **82 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `stringToPDFString()` connect `.has` to `stringToBytes`, `.push`, `shadow`, `ButtonWidgetAnnotation`, `.get`, `pdf.worker.min.mjs`, `Jbig2Stream`, `.getOperatorList`, `PDFDocument`, `CharCodeMap`, `.create`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **What connects `eslintConfig`, `nextConfig`, `$schema` to the rest of the system?**
  _378 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `actions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11043771043771043 - nodes in this community are weakly interconnected._
- **Why does `runUpload()` connect `edit-note-form.tsx` to `.get`, `actions.ts`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `edit-note-form.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1361344537815126 - nodes in this community are weakly interconnected._
- **Why does `shadow()` connect `shadow` to `ImageResizer`, `Font`, `CFFDict`, `pdf.worker.min.mjs`, `JpegStream`, `.getOperatorList`, `.parse`, `.has`, `InfoUtils`, `.toString`, `PDFEditor`, `stringToBytes`, `.push`, `.getBytes`, `.success`, `unreachable`, `.get`, `Util`, `PDFDocument`, `ColorSpace`, `CFFCompiler`, `ButtonWidgetAnnotation`, `Parser`, `Dict`, `LabCS`, `.add`, `BaseLocalCache`, `WasmImage`, `Jbig2Stream`, `XMLParserBase`, `.constructor`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Should `MIU Notes — agent guide` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._