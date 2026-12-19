TilawaSpace - sign the Samsung TV package (TilawaSpace.wgt)
============================================================
Samsung only accepts a .wgt signed with YOUR Samsung certificate, created with the SAME
Samsung account you use in Seller Office. That login can only happen on your computer.
It takes about 20 minutes, once. Later updates only need step 4.

1) Install Tizen Studio (with IDE)
   https://developer.tizen.org/development/tizen-studio/download
   Install to the default folder (Windows: C:\tizen-studio   Mac: ~/tizen-studio).

2) Install the Samsung extensions
   Open Tizen Studio > Tools > Package Manager > "Extension SDK" tab > install:
     - Samsung Certificate Extension
     - TV Extensions (latest version) - optional, only for the TV emulator

3) Create the Samsung certificate
   Tizen Studio > Tools > Certificate Manager > "+"
     - Choose: Samsung   (NOT "Tizen")
     - Device type: TV
     - Certificate profile name:  TilawaSpace      <- exactly this name
     - Author certificate: "Create a new author certificate"
         Author name: TilawaSpace, choose a password (keep it safe)
     - Sign in with your Samsung account (the Seller Office account)
     - Distributor certificate: keep the default ("Create a new distributor certificate"),
       privilege level: Public. Device ID (DUID): leave empty unless you test on your own TV.
     - Finish. Make sure the TilawaSpace profile has the green check (Active).
   KEEP a backup of the folder  tizen-studio-data/keystore  - every future update
   must be signed with this same author certificate.

4) Sign
   Windows: double-click  sign-windows.bat
   Mac:     double-click  sign-mac.command   (if blocked: right-click > Open)
   Result:  TilawaSpace.wgt  next to the script.

5) Upload
   Samsung Seller Office > TilawaSpace > App Package > upload TilawaSpace.wgt.
   Package id TlwSpace01, app id TlwSpace01.TilawaSpace, version 1.0.0.

The app files are in apps/tv/tizen (config.xml, index.html, icon.png); the scripts expect them in a folder named TilawaSpace next to them.

----------------------------------------------------------------------
TilawaSpace-1.0.0-signed.wgt (saved 2026-12-19)
  The Samsung TV package signed in Tizen Studio. It holds only public certificates and signatures
  (no private key), so it is safe in this public repository. NEVER add the .p12 files or their passwords here.
  - Author certificate: "TilawaSpace", issued by Samsung VD Author CA — valid until 19 Dec 2027.
  - Distributor signature: "Tizen Public Distributor" (the generic Tizen TEST certificate, expired 2022).
    Samsung Seller Office expects a Samsung distributor certificate ("Samsung VD Distributor").
    If the upload is refused: Tizen Studio > Certificate Manager > new profile > "Samsung" > TV,
    reuse the author certificate, create a NEW distributor certificate (privilege: Public), then sign again.
  - Version inside: 1.0.0 (apps/tv/tizen/config.xml is 1.0.1).
