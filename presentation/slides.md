---
theme: default
title: Αγορά Δεδομένων IoT με Προστασία Ιδιωτικότητας
author: Νικόλαος Παππάς
exportFilename: iot-health-sui-presentation
download: true
info: |
  ## Παρουσίαση Διπλωματικής Εργασίας
  Αγορά Δεδομένων IoT με Προστασία Ιδιωτικότητας χρησιμοποιώντας Blockchain και Κατωφλική Κρυπτογράφηση

  Νικόλαος Παππάς
mermaid:
  theme: 'default'
highlighter: shiki
drawings:
  persist: false
transition: none
colorSchema: light
fonts:
  sans: 'Inter'
  mono: 'Fira Code'
---

# Αγορά Δεδομένων IoT με Προστασία Ιδιωτικότητας

## χρησιμοποιώντας Blockchain και Κατωφλική Κρυπτογράφηση

<br>

**Νικόλαος Παππάς**

Επιβλέπων: Δενάζης Σπυρίδων

<br>

Τμήμα Ηλεκτρολόγων Μηχανικών και Τεχνολογίας Υπολογιστών

Πανεπιστήμιο Πατρών

---

# Περίγραμμα

1. **Εισαγωγή** - Τι κατασκευάσαμε, Ερευνητικό Ερώτημα & Πρόβλημα
2. **Σχετικές Εργασίες** - Υπάρχουσες Λύσεις & Κενά
3. **Προτεινόμενη Λύση** - Αρχιτεκτονική & Καινοτομίες
4. **Υλοποίηση** - Έξυπνα Συμβόλαια & Εφαρμογή
5. **Αξιολόγηση** - Δοκιμές, Απόδοση & Ασφάλεια
6. **Συμπεράσματα** - Συνεισφορά & Μελλοντική Εργασία
7. **Ερωτήσεις** - Ερωτήσεις & Απαντήσεις

---

# Τι Κατασκευάσαμε

## Μια Αγορά Δεδομένων IoT με Προστασία Ιδιωτικότητας

<div class="mt-8 text-lg">

Μια αποκεντρωμένη πλατφόρμα όπου οι συσκευές IoT αποθηκεύουν **κρυπτογραφημένα** δεδομένα αισθητήρων στο **Sui blockchain**. Οι ιδιοκτήτες των συσκευών ελέγχουν ποιος μπορεί να τα αποκρυπτογραφήσει — χωρίς την ανάγκη έμπιστου ενδιάμεσου.

</div>

<div class="mt-6 grid grid-cols-3 gap-4 text-center">

<div class="bg-blue-50 p-4 rounded-lg">

**Συσκευή IoT**

1 συσκευή, 3 αισθητήρες — υποβάλλει κρυπτογραφημένες παρτίδες κάθε 60 δευτερόλεπτα

</div>

<div class="bg-green-50 p-4 rounded-lg">

**Ιδιοκτήτης Συσκευής**

Καταχωρεί τη συσκευή, παρέχει ή ανακαλεί την πρόσβαση αποκρυπτογράφησης

</div>

<div class="bg-purple-50 p-4 rounded-lg">

**Καταναλωτής Δεδομένων**

Αιτείται πρόσβαση, αποκρυπτογραφεί δεδομένα μόνο αν βρίσκεται στη λίστα (whitelist)

</div>

</div>

<div class="mt-4">
<v-click>

<div class="bg-gray-50 p-2 rounded-lg text-center text-sm">

**Κεντρική ιδέα**: Τα δεδομένα κρυπτογραφούνται *στη συσκευή*, αποθηκεύονται on-chain και αποκρυπτογραφούνται μέσω κατανεμημένων εξυπηρετητών κλειδιών — καμία οντότητα δεν βλέπει ποτέ το αρχικό κείμενο.

</div>

</v-click>
</div>

---
layout: statement
---

# Ερευνητικό Ερώτημα

Πώς μπορούμε να σχεδιάσουμε μια αποκεντρωμένη αγορά δεδομένων IoT που να παρέχει **ισχυρές εγγυήσεις ιδιωτικότητας**, **επαληθεύσιμη ακεραιότητα δεδομένων** και **προγραμματιζόμενο έλεγχο πρόσβασης**, διατηρώντας παράλληλα **πρακτική απόδοση** και ελάχιστη **αρχιτεκτονική πολυπλοκότητα**;

<v-click>

**Προσέγγιση**: Συνδυασμός τεχνολογίας blockchain με κρυπτογράφηση κατωφλίου

</v-click>

---

# Ορισμός Προβλήματος

## Τέσσερις Βασικές Προκλήσεις

| Πρόκληση | Τρέχουσα Κατάσταση |
|-----------|---------------|
| **Κίνδυνοι Ιδιωτικότητας** | Δεδομένα σε απλή μορφή = "honeypot" για επιτιθέμενους |
| **Μοναδικά Σημεία Αποτυχίας** | Διακοπές ή παραβιάσεις εκθέτουν το σύνολο των δεδομένων |
| **Αδιαφανής Έλεγχος Πρόσβασης** | Περιορισμένη διαφάνεια ή δυνατότητα ελέγχου |
| **Ακεραιότητα Δεδομένων** | Έλλειψη κρυπτογραφικής επαλήθευσης παραποίησης |

<div class="mt-6">

<v-click>

<div class="bg-red-50 p-4 rounded-lg border-l-4 border-red-500">

> Οι υπάρχουσες αγορές IoT απαιτούν **έμπιστους ενδιάμεσους** για τη διαχείριση ευαίσθητων δεδομένων

</div>

</v-click>

</div>

---

# Σχετικές Εργασίες

## Υπάρχουσες Λύσεις & τα Κενά τους

| Προσέγγιση | Περιορισμός |
|----------|------------|
| **Παραδοσιακές Αγορές** | Κεντρική εμπιστοσύνη, κίνδυνοι ιδιωτικότητας |
| **Λύσεις μόνο με Blockchain** | Δεδομένα on-chain = μηδενική ιδιωτικότητα |
| **Λύσεις μόνο με Κρυπτογράφηση** | Κεντρική διαχείριση κλειδιών |
| **Υβριδικές Προσεγγίσεις** | Συχνά στερούνται επαλήθευσης ακεραιότητας |

<div class="mt-6">

<v-click>

<div class="bg-yellow-50 p-4 rounded-lg">

**Το Κενό**: Καμία υπάρχουσα λύση δεν συνδυάζει **κρυπτογράφηση κατωφλίου**, έλεγχο πρόσβασης μέσω blockchain ΚΑΙ **Merkle Roots** για **επαλήθευση ακεραιότητας**

</div>

</v-click>

</div>

---
zoom: 0.9
---

# Τι είναι το Blockchain;

Ένα **κατανεμημένο καθολικό** (distributed ledger) που μοιράζεται σε ένα δίκτυο υπολογιστών.

- **Blocks** — ομάδες συναλλαγών συνδεδεμένες κρυπτογραφικά.
- **Αποκεντρωμένο** — καμία κεντρική αρχή δεν ελέγχει τα δεδομένα.
- **Αμετάβλητο** — μετά την καταγραφή, τα δεδομένα δεν μπορούν να αλλοιωθούν χωρίς ανίχνευση.
- **Συναίνεση (Consensus)** — οι κόμβοι συμφωνούν για την κατάσταση του καθολικού.

<div class="bg-blue-50 p-4 rounded-lg mt-6">

Κάθε συμμετέχων διατηρεί ένα αντίγραφο — η παραποίηση ενός αντιγράφου απορρίπτεται από το δίκτυο.

</div>

---
zoom: 0.9
---

# Τι είναι η Κατωφλική Κρυπτογράφηση;

Τα δεδομένα κρυπτογραφούνται έτσι ώστε **πολλαπλοί εξυπηρετητές κλειδιών** να πρέπει να συνεργαστούν για την αποκρυπτογράφηση.

- **Διαμοιρασμένα κλειδιά** — κανένας εξυπηρετητής δεν κατέχει ολόκληρο το κλειδί.
- **Κατώφλι (t-of-n)** — π.χ. 2-από-3 εξυπηρετητές πρέπει να συμφωνήσουν για την αποκρυπτογράφηση.
- **Ανοχή σε σφάλματα** — το σύστημα λειτουργεί ακόμα και αν κάποιοι εξυπηρετητές είναι εκτός σύνδεσης.
- **Όχι μοναδικό σημείο αποτυχίας** — η παραβίαση ενός εξυπηρετητή δεν αποκαλύπτει τίποτα.

<div class="bg-blue-50 p-4 rounded-lg mt-6">

Ακόμα και ο διαχειριστής της πλατφόρμας δεν μπορεί να αποκρυπτογραφήσει δεδομένα χωρίς να ικανοποιηθεί το κατώφλι.

</div>

---
zoom: 0.9
---

# Τι είναι οι Αποδείξεις Δέντρου Merkle;

Ένα **δέντρο κατακερματισμού** (hash tree) που επαληθεύει την ακεραιότητα δεδομένων με μια ενιαία ρίζα (root hash).

- **Φύλλα (Leaf nodes)** — hashes μεμονωμένων στοιχείων δεδομένων.
- **Εσωτερικοί κόμβοι** — hashes των παιδιών τους, χτίζοντας προς τα πάνω.
- **Ρίζα (Root hash)** — μια τιμή που αντιπροσωπεύει το σύνολο των δεδομένων.
- **Απόδειξη (Proof)** — μια σύντομη διαδρομή από ένα φύλλο στη ρίζα, που αποδεικνύει τη συμπερίληψη.

<div class="bg-blue-50 p-4 rounded-lg mt-6">

Αποθηκεύουμε μόνο το root hash on-chain — επαληθεύουμε οποιοδήποτε στοιχείο χωρίς να αποκαλύπτουμε τα υπόλοιπα.

</div>

---
zoom: 0.9
---

# Τεχνολογικό Υπόβαθρο — Sui Blockchain + SEAL

<div class="grid grid-cols-2 gap-8">
<div>

**Sui Blockchain**
- Object-centric data model
- Οριστικοποίηση (finality) σε ~400ms
- ~$0.001 ανά συναλλαγή
- Move smart contracts

</div>
<div>

**SEAL (Threshold Encryption)**
- Boneh-Franklin IBE (BLS12-381)
- Κατώφλι 2-από-3 εξυπηρετητών
- Αποκρυπτογράφηση ελεγχόμενη από το blockchain
- Υποδομή Mysten Labs

</div>
</div>

<v-click>

<div class="bg-green-50 p-4 rounded-lg border-l-4 border-green-500 mt-6">

**Κεντρική Ιδέα**: Οι εξυπηρετητές SEAL ελέγχουν την έγκριση του έξυπνου συμβολαίου πριν την αποκρυπτογράφηση.

</div>

</v-click>

---

# Επισκόπηση Λύσης

## Τρεις Τεχνολογίες που Επιλύουν Τρία Προβλήματα

| Πρόβλημα | Τεχνολογία | Τρόπος Επίλυσης |
|---------|------------|---------------|
| Ιδιωτικότητα + Πρόσβαση | **SEAL Threshold Encryption** | Κρυπτογραφημένα δεδομένα. Απαιτούνται 2-από-3 κόμβοι |
| Ακεραιότητα | **Σωρευτικές Ρίζες Merkle** | Αλυσιδωτά hashes ανιχνεύουν κάθε παραποίηση |
| Μοναδικό Σημείο Αποτυχίας | **Sui Blockchain** | Αποκεντρωμένη, αμετάβλητη αποθήκευση |

<div class="mt-6">

<v-click>

<div class="bg-green-50 p-4 rounded-lg border-l-4 border-green-500">

**Κεντρική Ιδέα**: Συνδυασμός αποκρυπτογράφησης ελεγχόμενης από το blockchain με κατωφλική κρυπτογράφηση για πραγματική αποκέντρωση.

</div>

</v-click>

</div>

---

# Ρόλοι Χρηστών 1/2

<div class="grid grid-cols-2 gap-6">

<div class="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-500">

### Ιδιοκτήτης Συσκευής IoT

<div v-click="1">

- Καταχώρηση συσκευής IoT on-chain

</div>
<div v-click="2">

- Προσθήκη καταναλωτών στη λίστα αποκρυπτογράφησης (whitelist)

</div>
<div v-click="3">

- Αφαίρεση καταναλωτών από τη λίστα (whitelist)

</div>

</div>

<div class="bg-purple-50 p-4 rounded-lg border-l-4 border-purple-500">

### Καταναλωτής Δεδομένων

<div v-click="4">

- Αποκρυπτογράφηση δεδομένων αισθητήρων από συσκευή

</div>
<div v-click="5">

- Επιβεβαίωση ακεραιότητας και αυθεντικότητας δεδομένων

</div>

</div>

</div>

<div v-click="[1,2]" class="absolute bottom-4 left-0 right-0 flex justify-center">

```mermaid {scale: 0.55}
sequenceDiagram
    actor O as Owner
    participant W as Web App
    participant B as Sui Blockchain
    O->>W: Register new device
    W->>B: add_device()
    B-->>W: DeviceHistory + Whitelist created
    W-->>O: Device registered
```

</div>

<div v-click="[2,3]" class="absolute bottom-4 left-0 right-0 flex justify-center">

```mermaid {scale: 0.55}
sequenceDiagram
    actor O as Owner
    participant W as Web App
    participant B as Sui Blockchain
    O->>W: Add consumer address
    W->>B: grant_device_access()
    B-->>W: Whitelist updated
    W-->>O: Consumer can now decrypt
```

</div>

<div v-click="[3,4]" class="absolute bottom-4 left-0 right-0 flex justify-center">

```mermaid {scale: 0.55}
sequenceDiagram
    actor O as Owner
    participant W as Web App
    participant B as Sui Blockchain
    O->>W: Remove consumer address
    W->>B: revoke_device_access()
    B-->>W: Whitelist updated
    W-->>O: Consumer access revoked
```

</div>

<div v-click="[4,5]" class="absolute -bottom-4 left-0 right-0 flex justify-center">

```mermaid {scale: 0.46}
sequenceDiagram
    actor C as Consumer
    participant W as Web App
    participant S as SEAL Servers
    participant B as Sui Blockchain
    C->>W: Request device data
    W->>B: Fetch encrypted batch
    W->>S: Request decryption
    S->>B: seal_approve (check whitelist)
    B-->>S: Access approved
    S-->>W: Decrypted data
    W-->>C: Display sensor readings
```

</div>

<div v-click="5" class="absolute -bottom-4 left-0 right-0 flex justify-center">

```mermaid {scale: 0.5}
sequenceDiagram
    actor C as Consumer
    participant W as Web App
    participant B as Sui Blockchain
    C->>W: Verify data integrity
    W->>B: Fetch on-chain Merkle root
    W->>W: Rebuild Merkle tree from data
    W->>W: Compare roots
    W-->>C: Integrity confirmed
```

</div>

---

# Ρόλοι Χρηστών 2/2

<div class="flex justify-center mt-8">
<div class="bg-amber-50 p-6 rounded-lg border-l-4 border-amber-500 w-3/4">

### Δημιουργός Πλατφόρμας (Platform Deployer)

<v-clicks>

- Δημοσίευση έξυπνων συμβολαίων Move στο Sui blockchain
- Φιλοξενία της διαδικτυακής εφαρμογής (Vercel / self-hosted)

</v-clicks>

</div>
</div>

<v-click>

<div class="bg-yellow-50 p-4 rounded-lg mt-8 text-center">

Μετά τη δημοσίευση, ο δημιουργός **δεν έχει προνόμια ιδιοκτησίας** πάνω στο έξυπνο συμβόλαιο — είναι πλήρως αποκεντρωμένο.

</div>

</v-click>

---
zoom: 0.9
---

# Αρχιτεκτονική Συστήματος

## Σχεδιασμός Τεσσάρων Επιπέδων

<div class="flex justify-center">

```mermaid {scale: 0.75}
architecture-beta
    group iot_layer(cloud)[IoT Layer]
    group platform_layer(cloud)[Platform Layer]
    group blockchain_layer(cloud)[Blockchain Layer]
    group key_layer(cloud)[Key Management]

    service iot_device(server)[IoT Device] in iot_layer
    service web_app(internet)[Web Application] in platform_layer
    service sui_blockchain(database)[Sui Blockchain] in blockchain_layer
    service seal_servers(server)[SEAL Key Servers] in key_layer

    iot_device:R --> L:sui_blockchain
    iot_device:B --> T:seal_servers
    web_app:B --> T:sui_blockchain
    web_app:R --> L:seal_servers
    seal_servers:B --> T:sui_blockchain
```

</div>

<div class="bg-yellow-50 px-3 py-2 rounded-lg mt-2 text-center text-sm">

**Serverless**: Χωρίς backend API, χωρίς βάση δεδομένων — όλα τα δεδομένα βρίσκονται on-chain.

</div>

---
zoom: 0.9
---

# Συσκευή IoT 1/2

<div class="absolute top-4 right-4 w-96" style="transform: scale(0.70); transform-origin: top right;">

```mermaid
architecture-beta
    group iot_layer(cloud)[IoT Layer]
    group platform_layer(cloud)[Platform Layer]
    group blockchain_layer(cloud)[Blockchain Layer]
    group key_layer(cloud)[Key Management]

    service iot_device(server)[IoT Device] in iot_layer
    service web_app(blank)[Web Application] in platform_layer
    service sui_blockchain(blank)[Sui Blockchain] in blockchain_layer
    service seal_servers(blank)[SEAL Key Servers] in key_layer

    iot_device:R --> L:sui_blockchain
    iot_device:B --> T:seal_servers
    web_app:B --> T:sui_blockchain
    web_app:R --> L:seal_servers
    seal_servers:B --> T:sui_blockchain
```

</div>

<div class="mt-16 text-xl">
<v-clicks>

- 3 αισθητήρες: **temp** (20–35 °C), **co2** (400–1000 ppm), **humidity** (30–70 %)
- Συλλογή μετρήσεων κάθε 10'', ομαδοποίηση 6 στιγμιοτύπων ανά κύκλο 60''
- Κατασκευή δέντρων Merkle, κρυπτογράφηση SEAL, υποβολή στο blockchain

</v-clicks>
</div>

<v-click>

```
Μέτρηση 0: {"timestamp":1769894816947, "temp":29.62, "co2":805.61, "humidity":59.89}
...
...
Μέτρηση 5: {"timestamp":1769894866947, "temp":26.67, "co2":652.49, "humidity":58.75}

Ρίζα παρτίδας:  9f0e2280d7ac2dee...
Σωρευτική ρίζα: a3b1f4e809c6d2a7...

Κρυπτογραφημένο: 0x7a4f2e91c8b03d5f6e1a9284b7c5d03e8f6a2b41...
```

</v-click>

---
zoom: 0.9
---

# IoT Device 2/2

<div class="flex justify-center items-center h-4/5">
  <img src="/images/moc_iot.png" class="max-h-full rounded-lg shadow-lg" />
</div>

---
zoom: 0.9
---

# Διαδικτυακή Εφαρμογή (1/2)

<div class="absolute top-4 right-4 w-96" style="transform: scale(0.70); transform-origin: top right;">

```mermaid
architecture-beta
    group iot_layer(cloud)[IoT Layer]
    group platform_layer(cloud)[Platform Layer]
    group blockchain_layer(cloud)[Blockchain Layer]
    group key_layer(cloud)[Key Management]

    service iot_device(blank)[IoT Device] in iot_layer
    service web_app(internet)[Web Application] in platform_layer
    service sui_blockchain(blank)[Sui Blockchain] in blockchain_layer
    service seal_servers(blank)[SEAL Key Servers] in key_layer

    iot_device:R --> L:sui_blockchain
    iot_device:B --> T:seal_servers
    web_app:B --> T:sui_blockchain
    web_app:R --> L:seal_servers
    seal_servers:B --> T:sui_blockchain
```

</div>

<div class="mt-16 text-xl">
<v-clicks>

- Διεπαφή εγγραφής και διαχείρισης συσκευών
- Έλεγχος πρόσβασης — παροχή/ανάκληση δικαιωμάτων λίστας (whitelist)
- Αποκρυπτογράφηση SEAL για δεδομένα αισθητήρων
- Επαλήθευση ρίζας Merkle για ακεραιότητα δεδομένων
- Υλοποίηση με Next.js, Sui dApp Kit, και SEAL SDK

</v-clicks>
</div>

---
layout: two-cols
---

# Διαδικτυακή Εφαρμογή (2/2)

<img src="/images/implementation/03-dashboard.png" class="h-40 rounded shadow" />

**Dashboard**: Κάρτες συσκευών με κατάσταση

<img src="/images/implementation/04-device-registration.png" class="h-40 rounded shadow mt-2" />

**Εγγραφή**: Διεύθυνση, όνομα, αισθητήρες

::right::

<div class="ml-4">

<img src="/images/implementation/09-sensor-charts.png" class="h-40 rounded shadow" />

**Διαγράμματα**: Αποκρυπτογραφημένα δεδομένα

<img src="/images/implementation/10-merkle-verification.png" class="h-40 rounded shadow mt-2" />

**Επαλήθευση Merkle**: Υπολογισμένη έναντι On-chain

</div>

---
zoom: 0.9
---

# Sui Blockchain

<div class="absolute top-4 right-4 w-96" style="transform: scale(0.70); transform-origin: top right;">

```mermaid
architecture-beta
    group iot_layer(cloud)[IoT Layer]
    group platform_layer(cloud)[Platform Layer]
    group blockchain_layer(cloud)[Blockchain Layer]
    group key_layer(cloud)[Key Management]

    service iot_device(blank)[IoT Device] in iot_layer
    service web_app(blank)[Web Application] in platform_layer
    service sui_blockchain(database)[Sui Blockchain] in blockchain_layer
    service seal_servers(blank)[SEAL Key Servers] in key_layer

    iot_device:R --> L:sui_blockchain
    iot_device:B --> T:seal_servers
    web_app:B --> T:sui_blockchain
    web_app:R --> L:seal_servers
    seal_servers:B --> T:sui_blockchain
```

</div>

<div class="mt-16 text-xl">
<v-clicks>

- Αποθήκευση κρυπτογραφημένων παρτίδων ως on-chain αντικείμενα
- Διατήρηση σωρευτικών ριζών Merkle ανά συσκευή
- Επιβολή ελέγχου πρόσβασης και ιδιοκτησίας
- Εκτέλεση `seal_approve` για εξουσιοδότηση αποκρυπτογράφησης
- Παροχή αμετάβλητου ιστορικού ελέγχου για όλες τις συσκευές

</v-clicks>
</div>

---
zoom: 0.9
---

# Εξυπηρετητές Κλειδιών SEAL

<div class="absolute top-4 right-4 w-96" style="transform: scale(0.70); transform-origin: top right;">

```mermaid
architecture-beta
    group iot_layer(cloud)[IoT Layer]
    group platform_layer(cloud)[Platform Layer]
    group blockchain_layer(cloud)[Blockchain Layer]
    group key_layer(cloud)[Key Management]

    service iot_device(blank)[IoT Device] in iot_layer
    service web_app(blank)[Web Application] in platform_layer
    service sui_blockchain(blank)[Sui Blockchain] in blockchain_layer
    service seal_servers(server)[SEAL Key Servers] in key_layer

    iot_device:R --> L:sui_blockchain
    iot_device:B --> T:seal_servers
    web_app:B --> T:sui_blockchain
    web_app:R --> L:seal_servers
    seal_servers:B --> T:sui_blockchain
```

</div>

<div class="mt-16 text-xl">
<v-clicks>

- Κρυπτογράφηση βάσει ταυτότητας (Boneh-Franklin IBE, BLS12-381)
- Κατωφλική κρυπτογράφηση — 2-από-3 κόμβοι για αποκρυπτογράφηση
- Εξάλειψη μοναδικού σημείου αποτυχίας στη διαχείριση κλειδιών
- Επικύρωση πολιτικών πρόσβασης μέσω του έξυπνου συμβολαίου
- Κρυπτογράφηση στη συσκευή, αποκρυπτογράφηση στον καταναλωτή

</v-clicks>
</div>

---

# Ροές Δεδομένων (1/2)

## Συσκευή

<div class="bg-blue-50 p-6 rounded-lg">

<v-clicks>

1. Συλλογή μετρήσεων αισθητήρων κάθε **10 δευτερόλεπτα**
2. Μετά από **60 δευτερόλεπτα**, ομαδοποίηση **6 στιγμιοτύπων × 3 αισθητήρες = 18 μετρήσεις**
3. Κατασκευή δέντρου Merkle από τα 18 φύλλα → παραγωγή ρίζας παρτίδας
4. Διασύνδεση με την προηγούμενη ρίζα: $\text{Root}_n = H(\text{Root}_{n-1} \parallel H_{\text{batch}})$
5. Κρυπτογράφηση με SEAL (identity-based encryption)
6. Υποβολή σωρευτικής ρίζας + κρυπτογραφημένων δεδομένων στο Sui blockchain

</v-clicks>

</div>

<div class="flex justify-center mt-8">

```mermaid {theme: 'neutral', scale: 0.8}
stateDiagram-v2
    direction LR
    [*] --> Collect
    Collect --> Merkle
    Merkle --> Chain
    Chain --> Encrypt
    Encrypt --> Submit
    Submit --> Collect

    Collect: Collect Readings
    Merkle: Build Merkle Tree
    Chain: Chain Root
    Encrypt: SEAL Encrypt
    Submit: Submit to Sui
```

</div>

---

# Ροές Δεδομένων (2/2)

## Καταναλωτής

<div class="bg-blue-50 p-6 rounded-lg">

<v-clicks>

1. Αίτημα αποκρυπτογράφησης προς τους εξυπηρετητές SEAL
2. Οι εξυπηρετητές καλούν τη συνάρτηση `seal_approve` on-chain
3. Αν εγκριθεί: Τα δεδομένα αποκρυπτογραφούνται και επιστρέφονται
4. Επαλήθευση ότι η ρίζα Merkle ταυτίζεται με την on-chain ρίζα

</v-clicks>

</div>

<div class="flex justify-center mt-8">

```mermaid {theme: 'neutral', scale: 0.8}
stateDiagram-v2
    direction LR
    [*] --> Request
    Request --> Approve
    Approve --> Decrypt
    Decrypt --> Verify

    Request: Request Decryption
    Approve: seal_approve On-Chain
    Decrypt: Decrypt Data
    Verify: Verify Merkle Root
```

</div>

---
layout: center
---

# Demo

<video controls class="rounded shadow" style="max-height: 50vh;">
  <source src="/dipl-demo.mp4" type="video/mp4">
</video>

---
zoom: 0.9
---

# Στρατηγική Δοκιμών (Testing)

## Γιατί οι Δοκιμές είναι Κρίσιμες

- **Τα έξυπνα συμβόλαια είναι αμετάβλητα** — bugs δεν μπορούν να διορθωθούν εύκολα, καθιστώντας τον προ-εγκατάστασης έλεγχο κρίσιμο
- **Οι δοκιμές ενοποίησης (integration tests) επικυρώνουν τους στόχους** — επιβεβαιώνουν ότι το σύστημα λειτουργεί σωστά σε ρεαλιστικές συνθήκες
- **Ασφαλής εξέλιξη του κώδικα** — κατά την αναδιοργάνωση (refactoring), οι υπάρχουσες δοκιμές διασφαλίζουν τη σωστή λειτουργία
- **Ζωντανή τεκμηρίωση** — ένας νέος προγραμματιστής μπορεί να κατανοήσει την αναμενόμενη συμπεριφορά διαβάζοντας τις δοκιμές

<div class="mt-6">

**Αυτή η εργασία περιλαμβάνει δύο επίπεδα δοκιμών:**

| Επίπεδο | Πλαίσιο (Framework) | Δοκιμές | Κάλυψη |
|-------|-----------|-------|----------|
| Έξυπνα Συμβόλαια | Move Test | 35 | **95.90%** |
| TypeScript Utilities | Jest | 57 | **92%** |

</div>

---
zoom: 0.9
---

# Δοκιμές Έξυπνων Συμβολαίων Move

## 35 Δοκιμές · 95.90% Κάλυψη

<div class="grid grid-cols-2 gap-6 mt-4">

<div>

| Module | Κάλυψη | Δοκιμές |
|--------|----------|-------|
| `init` | 100.00% | 2 |
| `registry` | 95.83% | 9 |
| `device_history` | 95.70% | 5 |
| **Σενάρια E2E** | — | 19 |

<div class="mt-4 text-sm">

Όλοι οι κωδικοί σφαλμάτων έχουν δοκιμαστεί με `#[expected_failure]`

</div>

</div>

<div>

<img src="/images/evaluation/move-test-output.png" class="rounded shadow" style="max-height: 28rem;" />

</div>

</div>

---
zoom: 0.9
---

# Δοκιμές Ενοποίησης TypeScript

## 57 Δοκιμές · 92% Κάλυψη

<div class="grid grid-cols-2 gap-6 mt-4">

<div>

| Category | Tests |
|----------|-------|
| Cryptography | 12 |
| Merkle Trees | 15 |
| Device Processor | 10 |
| SEAL Encryption | 8 |
| Smart Contract Integration | 12 |

<div class="mt-4 text-sm">

Οι δοκιμές ενοποίησης εκτελούνται στο Sui testnet με πραγματικές συναλλαγές

</div>

</div>

<div>

<img src="/images/evaluation/jest-test-output.png" class="rounded shadow" />

</div>

</div>

---
zoom: 0.9
---

# Οικονομική Βιωσιμότητα

## Γιατί το Σύστημα Λειτουργεί στην Πράξη

- **Έλεγχος πρόσβασης με κόστος κάτω του λεπτού** — η παροχή ή ανάκληση πρόσβασης κοστίζει $0.001
- **Προβλέψιμο κόστος** — η υποβολή παρτίδων είναι το κύριο έξοδο και κλιμακώνεται γραμμικά
- **Περιθώρια περαιτέρω μείωσης του κόστους** — η μεταφορά δεδομένων σε αποκεντρωμένη αποθήκευση (Walrus/IPFS) και η μείωση των gas fees οδηγούν σε ισοτιμία κόστους
- **Μηδενικά έξοδα υποδομής** — οι επικυρωτές του Sui διαχειρίζονται τη συναίνεση και την αποθήκευση

<div class="bg-green-50 p-4 rounded-lg mt-6">

**Οικονομικά βιώσιμο** για πραγματικές εγκαταστάσεις IoT

</div>

---

# Ανάλυση Ασφαλείας

## Μοντέλο Απειλών & Προστασία

| Ιδιότητα | Μηχανισμός | Προστασία |
|----------|-----------|------------|
| **Εμπιστευτικότητα** | SEAL 2-of-3 threshold | Ένας διακομιστής δεν μπορεί να αποκρυπτογραφήσει |
| **Ακεραιότητα Πρόσβασης** | `seal_approve` on-chain | Κρυπτογραφική επιβολή πολιτικών |
| **Ακεραιότητα Δεδομένων** | Αλυσιδωτός κατακερματισμός Merkle | Ανίχνευση εισαγωγής, διαγραφής, αναδιάταξης |
| **Αυθεντικοποίηση** | Υπογραφές Ed25519 | Μόνο η συσκευή μπορεί να υποβάλει δεδομένα |

---

# Συνεισφορά

<div class="grid grid-cols-2 gap-4">

<div class="bg-blue-50 p-4 rounded-lg">
  <h3 class="font-bold text-blue-700">1. Αποκρυπτογράφηση μέσω Blockchain</h3>
  <p class="text-sm mt-2">Πρώτη πρακτική ενοποίηση SEAL + Sui με προγραμματιζόμενο έλεγχο πρόσβασης</p>
</div>

<div class="bg-green-50 p-4 rounded-lg">
  <h3 class="font-bold text-green-700">2. Σωρευτική Αλυσίδα Ριζών Merkle</h3>
  <p class="text-sm mt-2">Επαληθεύσιμες ροές δεδομένων IoT με καινοτόμο έλεγχο ακεραιότητας</p>
</div>

<div class="bg-purple-50 p-4 rounded-lg">
  <h3 class="font-bold text-purple-700">3. Serverless Web3 Αρχιτεκτονική</h3>
  <p class="text-sm mt-2">Εξάλειψη παραδοσιακών υποδομών backend - όλα τα δεδομένα on-chain</p>
</div>

<div class="bg-orange-50 p-4 rounded-lg">
  <h3 class="font-bold text-orange-700">4. Σχεδιασμός για το Μέλλον</h3>
  <p class="text-sm mt-2">Αρχιτεκτονική έτοιμη για Walrus για ενσωμάτωση αποκεντρωμένης αποθήκευσης</p>
</div>

</div>

---

# Περιορισμοί & Μελλοντική Εργασία

## Τρέχοντες Περιορισμοί

<v-clicks>

- Όριο συναλλαγής 128 KB για αποθήκευση δεδομένων on-chain
- Η αποθήκευση κλειδιών στη συσκευή απαιτεί φυσική ασφάλεια
- Ορατότητα μεταδεδομένων on-chain (έκθεση προτύπων συναλλαγών)

</v-clicks>

---

# Περιορισμοί & Μελλοντική Εργασία

## Μελλοντικές Κατευθύνσεις

<div class="bg-purple-50 p-6 rounded-lg">

<v-clicks>

- **Ενσωμάτωση Walrus**: Αποκεντρωμένη αποθήκευση για μεγάλο όγκο δεδομένων
- **Walrus Sites**: Πλήρως αποκεντρωμένη φιλοξενία του frontend
- **Πρόσβαση μέσω NFT**: Χρήση του Kiosk Standard για εμπορεύσιμα δικαιώματα πρόσβασης
- **Ενσωμάτωση Πληρωμών**: Συνδρομές και σταθερά νομίσματα (stablecoins)
- **PTB Batching**: Ομαδοποίηση συναλλαγών για βελτιστοποίηση κόστους

</v-clicks>

</div>

---
layout: center
class: text-center
---

# Ερωτήσεις & Απαντήσεις

<div class="flex flex-col items-center mt-6">

<img src="/images/qrcode_github.png" class="h-64 rounded shadow" />

<a href="https://github.com/1NickPappas/diploma-2025" class="mt-4 text-blue-600 text-sm">github.com/1NickPappas/diploma-2025</a>

</div>
