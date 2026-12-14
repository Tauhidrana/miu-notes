# Graph Report - miu-notes  (2026-12-14)

## Corpus Check
- 118 files · ~510,436 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 4134 nodes · 10240 edges · 196 communities (120 shown, 66 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 48 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e3fe49f6`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- createClientServer
- constants.ts
- MIU Notes — agent guide
- app/layout.tsx
- dependencies
- devDependencies
- compilerOptions
- (public)/notes/[id]/page.tsx
- cn
- logo.tsx
- global-search.tsx
- data.ts
- MIU Notes
- test-note-flow.mjs
- test-upload-lifecycle.mjs
- pdf.worker.min.mjs
- test-session.mjs
- 20260101000000_init_schema.sql
- OptionObject
- .getOperatorList
- 20260101000200_rpc_functions.sql
- test-typed-subject.mjs
- ContentObject
- check-tamper.mjs
- 20260101000100_enable_rls.sql
- create-admin.mjs
- screenshot.mjs
- smoke-test.mjs
- test-note-lifecycle.mjs
- plugins
- .has
- check-overflow.mjs
- readLocalEnv
- vercel-env.mjs
- verify-routes.mjs
- sw.js
- vercel.json
- configure-supabase-auth.mjs
- XFAObjectArray
- public.subject_counts_by_department
- public.promote_admin_if_allowlisted
- eslint.config.mjs
- next.config.ts
- lighthouse.mjs
- public.departments
- public.notes
- public.subjects
- public.subjects
- ConfigNamespace
- StringObject
- .toString
- LocaleSetNamespace
- TemplateNamespace
- getStringOption
- .get
- ExclGroup
- calculateSHA512
- warn
- Option01
- getInteger
- .getBytes
- .success
- XFAObject
- .push
- IntegerObject
- XhtmlObject
- shadow
- unreachable
- Dict
- getMeasurement
- ConnectionSetNamespace
- Annotation
- XRef
- FormatError
- Stream
- Util
- (protected)/page.tsx
- PsNode
- .parse
- PDFDocument
- ColorSpace
- CFFCompiler
- CMap
- ButtonWidgetAnnotation
- .create
- MathClamp
- .convert
- .fallbackToSystemFont
- Parser
- .extractCidKeyedFontProgram
- PsWasmCompiler
- .write
- find
- assert
- ._getAppearance
- Binder
- .#f
- .constructor
- MessageHandler
- .getUint16
- .compileGlyph
- BaseLocalCache
- .constructor
- Builder
- .getString
- Jbig2Stream
- SimpleDOMNode
- PSStackToTree
- .parse
- ChunkedStream
- ColorSpaceUtils
- XMLParserBase
- stringToBytes
- t
- .wrap
- .forEach
- WidgetAnnotation
- PDFFunctionFactory
- setupDoc
- GlobalImageCache
- .checkAndRepair
- XmlObject
- ChunkedStreamManager
- TextMeasure
- generate-logo-assets.mjs
- StructTreePage
- ImageResizer
- FakeUnicodeFont
- Font
- SingleIntersector
- JpegImage
- NullOptimizer
- CalRGBCS
- CFFDict
- StringStream
- JpegStream
- BasePDFStreamReader
- .makeHexColor
- Datasets
- .create
- XFAFactory
- XFAAttribute
- pdf-viewer.tsx
- package.json
- calculateSHA256
- .a
- lexer_Lexer
- .constructor
- WorkerTask
- BaseShading
- SimpleGlyph
- .compile
- MetadataParser
- addHTML
- CFFStrings
- PsJsCompiler
- TextState
- XFAParser
- AnnotationBorderStyle
- EvaluatorPreprocessor
- xdp_Xdp
- .[lf]
- Br
- Root
- PSStackBasedInterpreter
- signature_Signature
- Stylesheet
- Traverse
- EquateRange
- ImageEdit
- LocalPdfManager
- Radial
- Variables
- proxy.ts
- EvalState
- fonts_Glyph
- InfoUtils
- Name
- PDFWorkerStreamReader
- Rectangle
- WorkerMessageHandler
- clsx
- react
- @supabase/ssr
- sharp
- @types/node

## God Nodes (most connected - your core abstractions)
1. `XFAObject` - 207 edges
2. `warn()` - 173 edges
3. `ConfigNamespace` - 141 edges
4. `TemplateNamespace` - 115 edges
5. `shadow()` - 107 edges
6. `FormatError` - 90 edges
7. `getStringOption()` - 85 edges
8. `XFAObjectArray` - 66 edges
9. `Catalog` - 53 edges
10. `PDFEditor` - 52 edges

## Surprising Connections (you probably didn't know these)
- `generateMetadata()` --calls--> `getNoteById()`  [EXTRACTED]
  src/app/(public)/notes/[id]/page.tsx → src/lib/data.ts
- `SearchPage()` --calls--> `searchNotes()`  [EXTRACTED]
  src/app/(public)/search/page.tsx → src/lib/data.ts
- `AdminLayout()` --calls--> `isAdmin`  [EXTRACTED]
  src/app/admin/(protected)/layout.tsx → src/lib/auth.ts
- `togglePublish()` --calls--> `setNotePublished()`  [EXTRACTED]
  src/components/admin/edit-note-form.tsx → src/app/admin/actions.ts
- `togglePublished()` --calls--> `setNotePublished()`  [EXTRACTED]
  src/components/admin/notes-table.tsx → src/app/admin/actions.ts

## Import Cycles
- None detected.

## Communities (196 total, 66 thin omitted)

### Community 0 - "createClientServer"
Cohesion: 0.08
Nodes (50): AdminAuthError, createDepartment(), createNote(), createSubject(), deleteDepartment(), deleteNote(), deleteSubject(), DepartmentInput (+42 more)

### Community 1 - "constants.ts"
Cohesion: 0.14
Nodes (22): AddNoteForm(), acceptFile(), runUpload(), submit(), SubjectSuggestion, uploadReplacement(), SubjectSuggestion, ADMIN_EMAILS (+14 more)

### Community 2 - "MIU Notes — agent guide"
Cohesion: 0.11
Nodes (18): Brand assets, Brand rules, Deployment, Deployment, Design system, Folder structure, graphify, Grid tracks (+10 more)

### Community 3 - "app/layout.tsx"
Cohesion: 0.15
Nodes (14): metadata, viewport, ServiceWorkerRegistrar(), syncThemeColor(), systemTheme(), Theme, THEME_COLORS, ThemeContext (+6 more)

### Community 4 - "dependencies"
Cohesion: 0.11
Nodes (19): class-variance-authority, lucide-react, next, dependencies, class-variance-authority, lucide-react, next, pdfjs-dist (+11 more)

### Community 5 - "devDependencies"
Cohesion: 0.11
Nodes (19): eslint, eslint-config-next, lighthouse, devDependencies, eslint, eslint-config-next, lighthouse, playwright (+11 more)

### Community 6 - "compilerOptions"
Cohesion: 0.07
Nodes (28): dom, dom.iterable, esnext, **/*.mts, .next/dev/types/**/*.ts, next-env.d.ts, .next/types/**/*.ts, node_modules (+20 more)

### Community 7 - "(public)/notes/[id]/page.tsx"
Cohesion: 0.10
Nodes (29): EditNotePage(), instant, metadata, PageProps, AdminDashboardPage(), GET(), generateMetadata(), instant (+21 more)

### Community 8 - "cn"
Cohesion: 0.09
Nodes (41): AdminNewNotePage(), instant, metadata, DepartmentPage(), generateMetadata(), instant, PageProps, generateMetadata() (+33 more)

### Community 9 - "logo.tsx"
Cohesion: 0.07
Nodes (22): metadata, AdminLayout(), metadata, instant, metadata, AdminNav(), AdminNavRail(), LINKS (+14 more)

### Community 10 - "global-search.tsx"
Cohesion: 0.14
Nodes (12): instant, metadata, PageProps, SearchPage(), EMPTY_RECENT, GlobalSearch(), notifyRecentChanged(), readRecentSearches() (+4 more)

### Community 11 - "data.ts"
Cohesion: 0.09
Nodes (37): AdminNotesPage(), instant, metadata, PageProps, DepartmentsPage(), instant, metadata, DepartmentNoteCount() (+29 more)

### Community 12 - "MIU Notes"
Cohesion: 0.09
Nodes (21): 1. Install dependencies, 2. Configure the environment, 3. Apply the database migrations, 4. Create the first admin, 5. Run the development server, Adding notes, Branding, Features (+13 more)

### Community 13 - "test-note-flow.mjs"
Cohesion: 0.12
Nodes (12): createDisposableUser(), callAction(), cleanupNotes, cleanupObjects, cleanupSubjects, discoverActionId(), env, findActionIds() (+4 more)

### Community 14 - "test-upload-lifecycle.mjs"
Cohesion: 0.12
Nodes (9): deleteUserById(), actionBody, cleanupPaths, created, env, largeBody, mediumBody, noteRow (+1 more)

### Community 15 - "pdf.worker.min.mjs"
Cohesion: 0.01
Nodes (175): Aa, af, al, an, ar, argIsDict(), as, ba (+167 more)

### Community 16 - "test-session.mjs"
Cohesion: 0.18
Nodes (10): adminJwtHeaders, env, serviceHeaders, authCookieName(), createTestSession(), encodeSessionCookie(), env, signIn() (+2 more)

### Community 17 - "20260101000000_init_schema.sql"
Cohesion: 0.26
Nodes (10): public.set_updated_at, public.departments, public.notes, public.profiles, public.subjects, auth.users, trg_departments_updated_at, trg_notes_updated_at (+2 more)

### Community 18 - "OptionObject"
Cohesion: 0.02
Nodes (36): ADBE_JSConsole, ADBE_JSDebugger, Attributes, AutoSave, config_Validate, Conformance, Destination, DigestMethod (+28 more)

### Community 19 - ".getOperatorList"
Cohesion: 0.05
Nodes (21): addCachedImageOps(), AnnotationFactory, CheckedOperatorList, DummyShading, fetchBinaryData(), getColorConversionBatchSize(), getNewAnnotationsMap(), getTilingPatternIR() (+13 more)

### Community 20 - "20260101000200_rpc_functions.sql"
Cohesion: 0.33
Nodes (6): public.admin_dashboard_stats(), public.department_note_counts(), public.search_notes(), public.departments, public.notes, public.subjects

### Community 21 - "test-typed-subject.mjs"
Cohesion: 0.28
Nodes (7): check(), [email, password], env, main(), publicClient, purgeProbes(), service

### Community 22 - "ContentObject"
Cohesion: 0.02
Nodes (22): AlwaysEmbed, BehaviorOverride, BooleanElement, ContentObject, DateElement, DateTime, Decimal, DefaultTypeface (+14 more)

### Community 23 - "check-tamper.mjs"
Cohesion: 0.33
Nodes (6): adminHeaders, adminJwtHeaders, anonHeaders, env, rest(), snapshot()

### Community 24 - "20260101000100_enable_rls.sql"
Cohesion: 0.33
Nodes (4): public.handle_new_user, public.profiles, on_auth_user_created, public.is_admin()

### Community 25 - "create-admin.mjs"
Cohesion: 0.33
Nodes (5): adminHeaders, [email, password], env, existing, profile

### Community 26 - "screenshot.mjs"
Cohesion: 0.25
Nodes (6): createValidAbsoluteUrl(), ADMIN_ROUTES, outDir, PUBLIC_ROUTES, signIn(), WIDTHS

### Community 27 - "smoke-test.mjs"
Cohesion: 0.33
Nodes (3): adminHeaders, anonHeaders, env

### Community 28 - "test-note-lifecycle.mjs"
Cohesion: 0.33
Nodes (3): adminHeaders, anonHeaders, env

### Community 29 - "plugins"
Cohesion: 0.40
Nodes (4): plugins, $schema, @dietrichgebert/ponytail, @tarquinen/opencode-dcp@latest

### Community 30 - ".has"
Cohesion: 0.06
Nodes (17): addPageDict(), appendIfJavaScriptDict(), _collectJS(), deepCompare(), fetchRemoteDest(), FileSpec, getSoundFormat(), isName() (+9 more)

### Community 31 - "check-overflow.mjs"
Cohesion: 0.25
Nodes (5): ADMIN_ROUTES, ROUTES, WIDTHS, PdfPageCanvas(), draw()

### Community 32 - "readLocalEnv"
Cohesion: 0.20
Nodes (6): adminHeaders, env, probes, readLocalEnv(), authHeaders, env

### Community 33 - "vercel-env.mjs"
Cohesion: 0.40
Nodes (4): auth, env, targets, variables

### Community 36 - "vercel.json"
Cohesion: 0.50
Nodes (3): sin1, regions, $schema

### Community 37 - "configure-supabase-auth.mjs"
Cohesion: 0.50
Nodes (3): redirectList, redirectUrls, token

### Community 38 - "XFAObjectArray"
Cohesion: 0.03
Nodes (24): Acrobat, Agent, Config, config_FontInfo, ConnectionSet, DigestMethods, Encodings, Encryption (+16 more)

### Community 57 - "ConfigNamespace"
Cohesion: 0.02
Nodes (26): Acrobat7, Cache, Compression, config_Encryption, config_Message, config_Script, config_Template, ConfigNamespace (+18 more)

### Community 58 - "StringObject"
Cohesion: 0.03
Nodes (26): Amd, Base, Certificate, config_Picture, Creator, Enforce, ExcludeNS, GroupParent (+18 more)

### Community 59 - ".toString"
Cohesion: 0.06
Nodes (18): parseNestedOrder(), parseOnOff(), parseOrder(), computeIDs(), DocumentData, incrementalUpdate(), makeArr(), PageData (+10 more)

### Community 60 - "LocaleSetNamespace"
Cohesion: 0.03
Nodes (25): CalendarSymbols, CurrencySymbol, CurrencySymbols, DatePattern, DatePatterns, DateTimeSymbols, Day, DayNames (+17 more)

### Community 61 - "TemplateNamespace"
Cohesion: 0.03
Nodes (20): AppearanceFilter, Assist, BindItems, Connect, DateTimeEdit, DefaultUi, Encrypt, EncryptData (+12 more)

### Community 62 - "getStringOption"
Cohesion: 0.03
Nodes (24): Barcode, BatchOutput, Bind, Button, Calculate, Certificates, Compress, Event (+16 more)

### Community 63 - ".get"
Cohesion: 0.08
Nodes (8): escapePDFName(), fetchDest(), MurmurHash3_64, PDFEditor, Ref, writeDict(), writeObject(), writeValue()

### Community 64 - "ExclGroup"
Cohesion: 0.03
Nodes (13): Area, Border, ContentArea, ExclGroup, getAvailableSpace(), getContainedChildren(), getRelevant(), Image (+5 more)

### Community 65 - "calculateSHA512"
Cohesion: 0.06
Nodes (21): AES128Cipher, AES256Cipher, AESBaseCipher, ARCFourCipher, calculateMD5(), calculateSHA384(), calculateSHA512(), ch() (+13 more)

### Community 66 - "warn"
Cohesion: 0.06
Nodes (20): adjustMapping(), addPageError(), compileCharString(), bezierCurveTo(), lineTo(), moveTo(), compileGlyf(), lineTo() (+12 more)

### Community 67 - "Option01"
Cohesion: 0.03
Nodes (20): AddSilentPrint, AddViewerPreferences, Change, CompressLogicalStructure, config_Encrypt, ContentCopy, DocumentAssembly, Embed (+12 more)

### Community 68 - "getInteger"
Cohesion: 0.03
Nodes (19): Arc, Break, BreakAfter, BreakBefore, Comb, config_Area, Equate, ExData (+11 more)

### Community 69 - ".getBytes"
Cohesion: 0.05
Nodes (12): Ascii85Stream, AsciiHexStream, BrotliStream, DecodeStream, DecryptStream, FlateStream, JpxStream, LZWStream (+4 more)

### Community 70 - ".success"
Cohesion: 0.08
Nodes (26): applyAssist(), ariaLabel(), CheckButton, checkDimensions(), ChoiceList, computeBbox(), createWrapper(), Edge (+18 more)

### Community 71 - "XFAObject"
Cohesion: 0.04
Nodes (9): Bookend, Common, Data, Desc, Overflow, Present, Staple, Submit (+1 more)

### Community 72 - ".push"
Cohesion: 0.09
Nodes (26): addChildren(), generateFont(), getFamilyName(), getFontSubstitution(), getIndexes(), getPdfColorArray(), getQuadPoints(), getRgbColor() (+18 more)

### Community 73 - "IntegerObject"
Cohesion: 0.05
Nodes (13): AdjustData, AdobeExtensionLevel, CompressObjectStream, Copies, CurrentPage, IntegerObject, Level, MsgId (+5 more)

### Community 74 - "XhtmlObject"
Cohesion: 0.06
Nodes (12): B, Body, Html, I, Li, ol, Span, Sub (+4 more)

### Community 75 - "shadow"
Cohesion: 0.09
Nodes (3): Catalog, FeatureTest, shadow()

### Community 76 - "unreachable"
Cohesion: 0.07
Nodes (5): BasePdfManager, BasePDFStreamRangeReader, BaseStream, Pattern, unreachable()

### Community 77 - "Dict"
Cohesion: 0.12
Nodes (6): createImage(), createImageDict(), Dict, getModificationDate(), stringToAsciiOrUTF16BE(), stringToUTF16String()

### Community 78 - "getMeasurement"
Cohesion: 0.06
Nodes (12): Caption, Corner, Draw, Field, fixTextIndent(), getMeasurement(), ic, mapStyle() (+4 more)

### Community 79 - "ConnectionSetNamespace"
Cohesion: 0.06
Nodes (12): connection_set_Uri, ConnectionSetNamespace, EffectiveInputPolicy, EffectiveOutputPolicy, Operation, RootElement, SoapAction, SoapAddress (+4 more)

### Community 81 - "XRef"
Cohesion: 0.08
Nodes (7): InvalidPDFException, JpxError, ParserEOFException, sa, XRef, XRefEntryException, XRefParseException

### Community 82 - "FormatError"
Cohesion: 0.15
Nodes (17): expectInt(), expectString(), extendCMap(), FormatError, isCmd(), Lexer, Linearization, getInt() (+9 more)

### Community 83 - "Stream"
Cohesion: 0.08
Nodes (9): addHex(), BinaryCMapReader, BinaryCMapStream, CMapFactory, createBuiltInCMap(), hexToInt(), hexToStr(), incHex() (+1 more)

### Community 84 - "Util"
Cohesion: 0.09
Nodes (5): getTransformMatrix(), looksLikeUnsigned16BitNegative(), recoverSigned16BitBBox(), TranslatedFont, Util

### Community 85 - "(protected)/page.tsx"
Cohesion: 0.11
Nodes (18): metadata, DashboardStats, instant, metadata, GoogleSignInButton(), handleClick(), LoginForm(), handleReset() (+10 more)

### Community 86 - "PsNode"
Cohesion: 0.10
Nodes (11): ast_Parser, PsArgNode, PsBlock, PsIf, PsIfElse, PsNode, PsNumber, PsOperator (+3 more)

### Community 87 - ".parse"
Cohesion: 0.13
Nodes (6): CFFCharset, CFFEncoding, CFFFDSelect, CFFParser, parseIndex(), removeCharStringBytes()

### Community 89 - "ColorSpace"
Cohesion: 0.09
Nodes (5): AlternateCS, ColorSpace, DeviceRgbaCS, IccColorSpace, PatternCS

### Community 90 - "CFFCompiler"
Cohesion: 0.16
Nodes (3): CFFCompiler, CFFIndex, CFFOffsetTracker

### Community 92 - "ButtonWidgetAnnotation"
Cohesion: 0.15
Nodes (4): ButtonWidgetAnnotation, _collectAction(), collectActions(), getInheritableProperty()

### Community 93 - ".create"
Cohesion: 0.12
Nodes (16): CaretAnnotation, CircleAnnotation, FileAttachmentAnnotation, FreeTextAnnotation, HighlightAnnotation, LineAnnotation, LinkAnnotation, MarkupAnnotation (+8 more)

### Community 94 - "MathClamp"
Cohesion: 0.15
Nodes (8): convertBlackAndWhiteToRGBA(), convertToRGBA(), IndexedCS, MathClamp(), PDFImage, sumOpaqueRow(), sumPreblendedRow(), sumTransparentRow()

### Community 95 - ".convert"
Cohesion: 0.18
Nodes (9): createCmapTable(), createNameTable(), createOS2Table(), createPostscriptName(), createPostTable(), DataBuilder, getCharCodes(), getUnicodeRangeFor() (+1 more)

### Community 96 - ".fallbackToSystemFont"
Cohesion: 0.10
Nodes (14): applyStandardFontGlyphMap(), buildMapping(), buildToFontChar(), CharCodeMap, cn, en, fs, getEncoding() (+6 more)

### Community 97 - "Parser"
Cohesion: 0.18
Nodes (4): Cmd, isWhiteSpace(), Parser, rememberToken()

### Community 98 - ".extractCidKeyedFontProgram"
Cohesion: 0.19
Nodes (7): decrypt(), findBlock(), isHexDigit(), isSpecial(), toHexDigit(), Type1CharString, Type1Parser

### Community 100 - ".write"
Cohesion: 0.12
Nodes (4): CompositeGlyph, GlyfTable, Glyph, GlyphHeader

### Community 101 - "find"
Cohesion: 0.11
Nodes (11): find(), FontFinder, FontInfo, FontSelector, getCurrentPara(), makeObj(), selectFont(), serializeFontFamily() (+3 more)

### Community 102 - "assert"
Cohesion: 0.10
Nodes (12): assert(), BasePDFStream, compileFontInfo(), writeBuffer(), createPNGLikeImage(), createRawImage(), encodeStrings(), paethPredictor() (+4 more)

### Community 103 - "._getAppearance"
Cohesion: 0.24
Nodes (4): ErrorFont, escapeString(), getPdfColor(), numberToString()

### Community 104 - "Binder"
Cohesion: 0.21
Nodes (5): Binder, createText(), DataHandler, makeMap(), searchNode()

### Community 105 - ".#f"
Cohesion: 0.13
Nodes (3): CalGrayCS, DeviceCmykCS, LabCS

### Community 106 - ".constructor"
Cohesion: 0.22
Nodes (4): getB(), MeshShading, MeshStreamReader, parseShadingFunction()

### Community 107 - "MessageHandler"
Cohesion: 0.15
Nodes (5): AbortException, MessageHandler, ResponseException, UnknownErrorException, wrapReason()

### Community 108 - ".getUint16"
Cohesion: 0.20
Nodes (13): decodeScan(), decodeHuffman(), readBit(), receive(), receiveAndExtend(), DNLMarkerError, EOIMarkerError, findNextFileMarker() (+5 more)

### Community 109 - ".compileGlyph"
Cohesion: 0.12
Nodes (4): Commands, CompiledFont, lookupCmap(), Transform

### Community 110 - "BaseLocalCache"
Cohesion: 0.11
Nodes (6): BaseLocalCache, GlobalColorSpaceCache, LocalGStateCache, LocalImageCache, LocalTilingPatternCache, RegionalImageCache

### Community 111 - ".constructor"
Cohesion: 0.13
Nodes (3): JBig2CCITTFaxImage, Jbig2Error, WasmImage

### Community 112 - "Builder"
Cohesion: 0.14
Nodes (4): Builder, Empty, n, UnknownNamespace

### Community 113 - ".getString"
Cohesion: 0.16
Nodes (6): DatasetReader, decodeString(), isDict(), parseXFAPath(), stringToUTF8String(), StructElementNode

### Community 114 - "Jbig2Stream"
Cohesion: 0.12
Nodes (3): CCITTFaxStream, Jbig2Stream, JpxImage

### Community 115 - "SimpleDOMNode"
Cohesion: 0.14
Nodes (3): DatasetXMLParser, SimpleDOMNode, SimpleXMLParser

### Community 116 - "PSStackToTree"
Cohesion: 0.26
Nodes (3): PsBinaryNode, PsConstNode, PSStackToTree

### Community 117 - ".parse"
Cohesion: 0.24
Nodes (6): buildPostScriptWasmFunction(), interpolate(), parsePostScriptFunction(), PDFFunction, setArity(), toNumberArray()

### Community 119 - "ColorSpaceUtils"
Cohesion: 0.12
Nodes (4): CmykICCBasedCS, ColorSpaceUtils, DeviceGrayCS, DeviceRgbCS

### Community 121 - "stringToBytes"
Cohesion: 0.23
Nodes (5): bytesToString(), CipherTransform, getFontFileType(), isTrueTypeCollectionFile(), stringToBytes()

### Community 122 - "t"
Cohesion: 0.13
Nodes (13): buildComponentData(), decodeBlock(), decodeMcu(), fetchSync(), getBlockBufferOffset(), getUint8ArrayMemory0(), passArray8ToWasm0(), qcms_convert_array() (+5 more)

### Community 123 - ".wrap"
Cohesion: 0.17
Nodes (3): CFF, CFFHeader, Type1Font

### Community 124 - ".forEach"
Cohesion: 0.14
Nodes (3): amendFallbackToUnicode(), IdentityToUnicodeMap, ToUnicodeMap

### Community 125 - "WidgetAnnotation"
Cohesion: 0.13
Nodes (4): ChoiceWidgetAnnotation, SignatureWidgetAnnotation, TextWidgetAnnotation, WidgetAnnotation

### Community 126 - "PDFFunctionFactory"
Cohesion: 0.13
Nodes (4): AppearanceStreamEvaluator, LocalColorSpaceCache, LocalFunctionCache, PDFFunctionFactory

### Community 127 - "setupDoc"
Cohesion: 0.24
Nodes (7): arrayBuffersToBytes(), NetworkPdfManager, ensureNotTerminated(), setupDoc(), onFailure(), onSuccess(), pdfManagerReady()

### Community 129 - ".checkAndRepair"
Cohesion: 0.20
Nodes (10): readNameTable(), readTableEntry(), readTables(), sanitizeGlyph(), int16(), isMacNameRecord(), isWinNameRecord(), signedInt16() (+2 more)

### Community 132 - "TextMeasure"
Cohesion: 0.21
Nodes (3): layoutText(), P, TextMeasure

### Community 133 - "generate-logo-assets.mjs"
Cohesion: 0.14
Nodes (8): BOUNDS, brand, BRAND_BLUE, FULL, PAPER, root, source, WHITE

### Community 136 - "FakeUnicodeFont"
Cohesion: 0.24
Nodes (3): codePointIter(), FakeUnicodeFont, stringToUTF16HexString()

### Community 137 - "Font"
Cohesion: 0.23
Nodes (4): convertCidString(), Font, un, yn

### Community 142 - "CFFDict"
Cohesion: 0.22
Nodes (3): CFFDict, CFFPrivateDict, CFFTopDict

### Community 143 - "StringStream"
Cohesion: 0.27
Nodes (5): DefaultAppearanceEvaluator, InkAnnotation, parseDefaultAppearance(), StringStream, writeLineToCurveToAppearance()

### Community 147 - "Datasets"
Cohesion: 0.20
Nodes (3): Datasets, datasets_Data, DatasetsNamespace

### Community 148 - ".create"
Cohesion: 0.20
Nodes (5): FontRendererFactory, getSubroutineBias(), parseCff(), TrueTypeCompiled, Type2Compiled

### Community 151 - "pdf-viewer.tsx"
Cohesion: 0.20
Nodes (5): PdfDocument, PdfDocumentView(), PdfLoadingTask, PdfViewer(), ZOOM_STEPS

### Community 152 - "package.json"
Cohesion: 0.22
Nodes (8): name, private, scripts, build, dev, lint, start, version

### Community 153 - "calculateSHA256"
Cohesion: 0.31
Nodes (8): calculate_sha256_ch(), calculate_sha256_littleSigma(), calculate_sha256_littleSigmaPrime(), calculate_sha256_maj(), calculate_sha256_sigma(), calculate_sha256_sigmaPrime(), calculateSHA256(), rotr()

### Community 154 - ".a"
Cohesion: 0.33
Nodes (6): parseOperand(), Ga(), receiveInstance(), Za(), receiveInstance(), updateMemoryViews()

### Community 158 - "BaseShading"
Cohesion: 0.25
Nodes (4): BaseShading, buildMeshVertexData(), FunctionBasedShading, RadialAxialShading

### Community 160 - ".compile"
Cohesion: 0.43
Nodes (4): encodeASCIIString(), section(), unsignedLEB128(), vec()

### Community 162 - "addHTML"
Cohesion: 0.29
Nodes (3): addHTML(), createLine(), flushHTML()

### Community 170 - ".[lf]"
Cohesion: 0.40
Nodes (3): a, fixURL(), recoverJsURL()

### Community 182 - "proxy.ts"
Cohesion: 0.67
Nodes (3): config, extractNoteId(), proxy()

## Knowledge Gaps
- **381 isolated node(s):** `eslintConfig`, `nextConfig`, `$schema`, `@dietrichgebert/ponytail`, `@tarquinen/opencode-dcp@latest` (+376 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1159 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **66 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `stringToPDFString()` connect `.has` to `warn`, `.push`, `shadow`, `pdf.worker.min.mjs`, `Annotation`, `.getString`, `Jbig2Stream`, `.getOperatorList`, `stringToBytes`, `.toString`, `ButtonWidgetAnnotation`, `.get`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._
- **Why does `runUpload()` connect `constants.ts` to `createClientServer`, `.has`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Why does `TemplateNamespace` connect `TemplateNamespace` to `pdf.worker.min.mjs`, `OptionObject`, `.makeHexColor`, `ContentObject`, `XFAObjectArray`, `Traverse`, `ImageEdit`, `Radial`, `Variables`, `StringObject`, `.toString`, `Rectangle`, `getStringOption`, `ExclGroup`, `getInteger`, `.success`, `XFAObject`, `getMeasurement`, `MathClamp`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **What connects `eslintConfig`, `nextConfig`, `$schema` to the rest of the system?**
  _381 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `createClientServer` be split into smaller, more focused modules?**
  _Cohesion score 0.08302485457429931 - nodes in this community are weakly interconnected._
- **Should `constants.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14408602150537633 - nodes in this community are weakly interconnected._
- **Should `MIU Notes — agent guide` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._