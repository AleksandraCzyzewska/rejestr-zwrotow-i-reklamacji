// Fictional sample data (no real customers). Dates are shifted at load time so that
// the cases always look "recent" relative to today.
const BASE_DAY = '2026-11-28';
const DAY_MS = 24 * 60 * 60 * 1000;

const SAMPLE = {
 "app": "rejestr-zwrotow-i-reklamacji",
 "schemaVersion": 1,
 "exportedAt": "2026-11-28T13:00:00.000Z",
 "options": {
  "photos": false,
  "bankAccounts": false
 },
 "settings": {},
 "counters": [
  {
   "key": "ZW-2026",
   "value": 7
  },
  {
   "key": "RK-2026",
   "value": 8
  }
 ],
 "cases": [
  {
   "id": "demo-zw-1",
   "register": "return",
   "number": "ZW/2026/0001",
   "status": "reported",
   "reportedAt": "2026-11-25",
   "orderNumber": "48235",
   "orderDate": "2026-10-11",
   "deliveryDate": "2026-10-14",
   "customer": {
    "name": "Magdalena Kozłowska",
    "email": "magdalena.kozlowska26@example.pl",
    "phone": "+48 682 848 129",
    "address": {
     "street": "ul. Świdnicka 79",
     "zip": "50-100",
     "city": "Wrocław"
    },
    "bankAccount": ""
   },
   "product": {
    "name": "Lampa ogrodowa słupek 60 cm IP65",
    "sku": "LOG-S-60",
    "quantity": 1,
    "lightSource": "",
    "powerW": null,
    "voltage": "",
    "brand": "",
    "serialOrBatch": ""
   },
   "reason": "withdrawal",
   "description": "Klient odstąpił od umowy mailem.",
   "decision": {
    "type": "",
    "decidedAt": "",
    "communicatedAt": "",
    "refundAmount": null,
    "refundedAt": "",
    "shippingCost": null,
    "lossCost": null,
    "goodsCondition": "",
    "restock": false
   },
   "photoIds": [],
   "history": [
    {
     "ts": "2026-11-25T10:28:00.000Z",
     "from": null,
     "to": "reported",
     "note": "Utworzono sprawę"
    }
   ],
   "notes": [
    {
     "ts": "2026-11-25T10:28:00.000Z",
     "text": "Rozmowa telefoniczna z klientem."
    }
   ],
   "createdAt": "2026-11-25T10:28:00.000Z",
   "updatedAt": "2026-11-25T10:28:00.000Z",
   "closedAt": null
  },
  {
   "id": "demo-zw-2",
   "register": "return",
   "number": "ZW/2026/0002",
   "status": "in_transit",
   "reportedAt": "2026-11-19",
   "orderNumber": "48232",
   "orderDate": "2026-10-09",
   "deliveryDate": "2026-10-12",
   "customer": {
    "name": "Paweł Kamiński",
    "email": "pawel.kaminski68@example.pl",
    "phone": "+48 778 127 876",
    "address": {
     "street": "ul. Mariacka 107",
     "zip": "40-001",
     "city": "Katowice"
    },
    "bankAccount": ""
   },
   "product": {
    "name": "Plafon LED 36W okrągły 45 cm",
    "sku": "PL-LED-36-45",
    "quantity": 1,
    "lightSource": "",
    "powerW": null,
    "voltage": "",
    "brand": "",
    "serialOrBatch": ""
   },
   "reason": "style",
   "description": "Kolor nie pasuje do wnętrza.",
   "decision": {
    "type": "",
    "decidedAt": "",
    "communicatedAt": "",
    "refundAmount": null,
    "refundedAt": "",
    "shippingCost": null,
    "lossCost": null,
    "goodsCondition": "",
    "restock": false
   },
   "photoIds": [],
   "history": [
    {
     "ts": "2026-11-19T10:39:00.000Z",
     "from": null,
     "to": "reported",
     "note": "Utworzono sprawę"
    },
    {
     "ts": "2026-11-21T12:00:00.000Z",
     "from": "reported",
     "to": "in_transit",
     "note": ""
    }
   ],
   "notes": [],
   "createdAt": "2026-11-19T10:39:00.000Z",
   "updatedAt": "2026-11-21T12:00:00.000Z",
   "closedAt": null
  },
  {
   "id": "demo-zw-3",
   "register": "return",
   "number": "ZW/2026/0003",
   "status": "inspection",
   "reportedAt": "2026-11-16",
   "orderNumber": "48242",
   "orderDate": "2026-10-13",
   "deliveryDate": "2026-10-16",
   "customer": {
    "name": "Ewa Lewandowska",
    "email": "ewa.lewandowska22@example.pl",
    "phone": "+48 514 254 704",
    "address": {
     "street": "ul. Floriańska 103",
     "zip": "30-001",
     "city": "Kraków"
    },
    "bankAccount": ""
   },
   "product": {
    "name": "Lampa ogrodowa słupek 60 cm IP65",
    "sku": "LOG-S-60",
    "quantity": 1,
    "lightSource": "",
    "powerW": null,
    "voltage": "",
    "brand": "",
    "serialOrBatch": ""
   },
   "reason": "size",
   "description": "Lampa za duża do pokoju.",
   "decision": {
    "type": "",
    "decidedAt": "",
    "communicatedAt": "",
    "refundAmount": null,
    "refundedAt": "",
    "shippingCost": null,
    "lossCost": null,
    "goodsCondition": "",
    "restock": false
   },
   "photoIds": [],
   "history": [
    {
     "ts": "2026-11-16T10:03:00.000Z",
     "from": null,
     "to": "reported",
     "note": "Utworzono sprawę"
    },
    {
     "ts": "2026-11-18T12:02:00.000Z",
     "from": "reported",
     "to": "inspection",
     "note": ""
    }
   ],
   "notes": [],
   "createdAt": "2026-11-16T10:03:00.000Z",
   "updatedAt": "2026-11-18T12:02:00.000Z",
   "closedAt": null
  },
  {
   "id": "demo-zw-4",
   "register": "return",
   "number": "ZW/2026/0004",
   "status": "fulfilment",
   "reportedAt": "2026-11-08",
   "orderNumber": "48226",
   "orderDate": "2026-10-05",
   "deliveryDate": "2026-10-08",
   "customer": {
    "name": "Piotr Dąbrowski",
    "email": "piotr.dabrowski95@example.pl",
    "phone": "+48 700 992 608",
    "address": {
     "street": "ul. Floriańska 64",
     "zip": "30-001",
     "city": "Kraków"
    },
    "bankAccount": ""
   },
   "product": {
    "name": "Kinkiet Loft metalowy czarny",
    "sku": "KIN-77",
    "quantity": 1,
    "lightSource": "",
    "powerW": null,
    "voltage": "",
    "brand": "",
    "serialOrBatch": ""
   },
   "reason": "withdrawal",
   "description": "Towar wrócił nieużywany.",
   "decision": {
    "type": "refund",
    "decidedAt": "2026-11-13",
    "communicatedAt": "",
    "refundAmount": 11900,
    "refundedAt": "",
    "shippingCost": 1499,
    "lossCost": null,
    "goodsCondition": "like_new",
    "restock": true
   },
   "photoIds": [],
   "history": [
    {
     "ts": "2026-11-08T10:56:00.000Z",
     "from": null,
     "to": "reported",
     "note": "Utworzono sprawę"
    },
    {
     "ts": "2026-11-10T12:15:00.000Z",
     "from": "reported",
     "to": "fulfilment",
     "note": ""
    }
   ],
   "notes": [],
   "createdAt": "2026-11-08T10:56:00.000Z",
   "updatedAt": "2026-11-10T12:15:00.000Z",
   "closedAt": null
  },
  {
   "id": "demo-zw-5",
   "register": "return",
   "number": "ZW/2026/0005",
   "status": "closed",
   "reportedAt": "2026-10-29",
   "orderNumber": "48270",
   "orderDate": "2026-10-24",
   "deliveryDate": "2026-10-27",
   "customer": {
    "name": "Piotr Zieliński",
    "email": "piotr.zielinski32@example.pl",
    "phone": "",
    "address": {
     "street": "ul. Mariacka 1",
     "zip": "40-001",
     "city": "Katowice"
    },
    "bankAccount": ""
   },
   "product": {
    "name": "Kinkiet LED łazienkowy IP44",
    "sku": "KIN-LED-IP44",
    "quantity": 1,
    "lightSource": "",
    "powerW": null,
    "voltage": "",
    "brand": "",
    "serialOrBatch": ""
   },
   "reason": "expectations",
   "description": "Zwrot środków wykonany.",
   "decision": {
    "type": "refund",
    "decidedAt": "2026-11-02",
    "communicatedAt": "",
    "refundAmount": 13900,
    "refundedAt": "2026-11-06",
    "shippingCost": null,
    "lossCost": null,
    "goodsCondition": "like_new",
    "restock": true
   },
   "photoIds": [],
   "history": [
    {
     "ts": "2026-10-29T10:49:00.000Z",
     "from": null,
     "to": "reported",
     "note": "Utworzono sprawę"
    },
    {
     "ts": "2026-10-31T12:29:00.000Z",
     "from": "reported",
     "to": "closed",
     "note": ""
    }
   ],
   "notes": [],
   "createdAt": "2026-10-29T10:49:00.000Z",
   "updatedAt": "2026-10-31T12:29:00.000Z",
   "closedAt": "2026-10-31T12:29:00.000Z"
  },
  {
   "id": "demo-zw-6",
   "register": "return",
   "number": "ZW/2026/0006",
   "status": "waiting_customer",
   "reportedAt": "2026-11-10",
   "orderNumber": "48263",
   "orderDate": "2026-10-20",
   "deliveryDate": "2026-10-23",
   "customer": {
    "name": "Katarzyna Lewandowska",
    "email": "katarzyna.lewandowska12@example.pl",
    "phone": "+48 593 535 174",
    "address": {
     "street": "ul. Lipowa 118",
     "zip": "15-001",
     "city": "Białystok"
    },
    "bankAccount": ""
   },
   "product": {
    "name": "Lampa wisząca Loft 40 cm czarna",
    "sku": "LW-LOFT-40-CZ",
    "quantity": 1,
    "lightSource": "",
    "powerW": null,
    "voltage": "",
    "brand": "",
    "serialOrBatch": ""
   },
   "reason": "wrong_order",
   "description": "Czekamy na numer rachunku do zwrotu.",
   "decision": {
    "type": "",
    "decidedAt": "",
    "communicatedAt": "",
    "refundAmount": null,
    "refundedAt": "",
    "shippingCost": null,
    "lossCost": null,
    "goodsCondition": "",
    "restock": false
   },
   "photoIds": [],
   "history": [
    {
     "ts": "2026-11-10T10:28:00.000Z",
     "from": null,
     "to": "reported",
     "note": "Utworzono sprawę"
    },
    {
     "ts": "2026-11-12T12:37:00.000Z",
     "from": "reported",
     "to": "waiting_customer",
     "note": ""
    }
   ],
   "notes": [
    {
     "ts": "2026-11-10T10:28:00.000Z",
     "text": "Rozmowa telefoniczna z klientem."
    }
   ],
   "createdAt": "2026-11-10T10:28:00.000Z",
   "updatedAt": "2026-11-12T12:37:00.000Z",
   "closedAt": null
  },
  {
   "id": "demo-zw-7",
   "register": "return",
   "number": "ZW/2026/0007",
   "status": "cancelled",
   "reportedAt": "2026-11-23",
   "orderNumber": "48215",
   "orderDate": "2026-10-02",
   "deliveryDate": "2026-10-05",
   "customer": {
    "name": "Agnieszka Wiśniewska",
    "email": "agnieszka.wisniewska14@example.pl",
    "phone": "+48 596 481 199",
    "address": {
     "street": "ul. Lipowa 16",
     "zip": "15-001",
     "city": "Białystok"
    },
    "bankAccount": ""
   },
   "product": {
    "name": "Żarówka LED E27 10W ciepła (3 szt.)",
    "sku": "ZAR-E27-10-3",
    "quantity": 1,
    "lightSource": "",
    "powerW": null,
    "voltage": "",
    "brand": "",
    "serialOrBatch": ""
   },
   "reason": "other",
   "description": "Klient wycofał zgłoszenie.",
   "decision": {
    "type": "",
    "decidedAt": "",
    "communicatedAt": "",
    "refundAmount": null,
    "refundedAt": "",
    "shippingCost": null,
    "lossCost": null,
    "goodsCondition": "",
    "restock": false
   },
   "photoIds": [],
   "history": [
    {
     "ts": "2026-11-23T10:33:00.000Z",
     "from": null,
     "to": "reported",
     "note": "Utworzono sprawę"
    },
    {
     "ts": "2026-11-25T12:14:00.000Z",
     "from": "reported",
     "to": "cancelled",
     "note": ""
    }
   ],
   "notes": [],
   "createdAt": "2026-11-23T10:33:00.000Z",
   "updatedAt": "2026-11-25T12:14:00.000Z",
   "closedAt": "2026-11-25T12:14:00.000Z"
  },
  {
   "id": "demo-rk-1",
   "register": "complaint",
   "number": "RK/2026/0001",
   "status": "reported",
   "reportedAt": "2026-11-26",
   "orderNumber": "48259",
   "orderDate": "2026-10-18",
   "deliveryDate": "2026-10-21",
   "customer": {
    "name": "Tomasz Łukasik",
    "email": "tomasz.lukasik66@example.pl",
    "phone": "+48 557 907 334",
    "address": {
     "street": "ul. Mariacka 57",
     "zip": "40-001",
     "city": "Katowice"
    },
    "bankAccount": ""
   },
   "product": {
    "name": "Lampa wisząca Boho rattan 50 cm",
    "sku": "LW-BOHO-50",
    "quantity": 1,
    "lightSource": "",
    "powerW": null,
    "voltage": "",
    "brand": "",
    "serialOrBatch": "PART-2611"
   },
   "reason": "no_light",
   "description": "Lampa nie włącza się po montażu.",
   "decision": {
    "type": "",
    "decidedAt": "",
    "communicatedAt": "",
    "refundAmount": null,
    "refundedAt": "",
    "shippingCost": null,
    "lossCost": null,
    "goodsCondition": "",
    "restock": false
   },
   "photoIds": [],
   "history": [
    {
     "ts": "2026-11-26T10:31:00.000Z",
     "from": null,
     "to": "reported",
     "note": "Utworzono sprawę"
    }
   ],
   "notes": [
    {
     "ts": "2026-11-26T10:31:00.000Z",
     "text": "Wysłano wiadomość z prośbą o zdjęcia."
    }
   ],
   "createdAt": "2026-11-26T10:31:00.000Z",
   "updatedAt": "2026-11-26T10:31:00.000Z",
   "closedAt": null
  },
  {
   "id": "demo-rk-2",
   "register": "complaint",
   "number": "RK/2026/0002",
   "status": "diagnosis",
   "reportedAt": "2026-11-22",
   "orderNumber": "48244",
   "orderDate": "2026-10-13",
   "deliveryDate": "2026-10-16",
   "customer": {
    "name": "Ewa Lewandowska",
    "email": "ewa.lewandowska28@example.pl",
    "phone": "+48 623 882 700",
    "address": {
     "street": "ul. Krakowskie Przedmieście 112",
     "zip": "20-001",
     "city": "Lublin"
    },
    "bankAccount": ""
   },
   "product": {
    "name": "Plafon LED 36W okrągły 45 cm",
    "sku": "PL-LED-36-45",
    "quantity": 1,
    "lightSource": "",
    "powerW": null,
    "voltage": "",
    "brand": "",
    "serialOrBatch": "PART-2603"
   },
   "reason": "flicker",
   "description": "Migotanie przy ściemniaczu.",
   "decision": {
    "type": "",
    "decidedAt": "",
    "communicatedAt": "",
    "refundAmount": null,
    "refundedAt": "",
    "shippingCost": null,
    "lossCost": null,
    "goodsCondition": "",
    "restock": false
   },
   "photoIds": [],
   "history": [
    {
     "ts": "2026-11-22T10:42:00.000Z",
     "from": null,
     "to": "reported",
     "note": "Utworzono sprawę"
    },
    {
     "ts": "2026-11-24T12:05:00.000Z",
     "from": "reported",
     "to": "diagnosis",
     "note": ""
    }
   ],
   "notes": [],
   "createdAt": "2026-11-22T10:42:00.000Z",
   "updatedAt": "2026-11-24T12:05:00.000Z",
   "closedAt": null
  },
  {
   "id": "demo-rk-3",
   "register": "complaint",
   "number": "RK/2026/0003",
   "status": "received",
   "reportedAt": "2026-11-17",
   "orderNumber": "48290",
   "orderDate": "2026-10-31",
   "deliveryDate": "2026-11-03",
   "customer": {
    "name": "Agnieszka Lewandowska",
    "email": "agnieszka.lewandowska51@example.pl",
    "phone": "+48 600 830 112",
    "address": {
     "street": "ul. Floriańska 108",
     "zip": "30-001",
     "city": "Kraków"
    },
    "bankAccount": ""
   },
   "product": {
    "name": "Lampa dziecięca Księżyc nocna",
    "sku": "LD-KSZ",
    "quantity": 1,
    "lightSource": "",
    "powerW": null,
    "voltage": "",
    "brand": "",
    "serialOrBatch": ""
   },
   "reason": "buzz",
   "description": "Buczy po włączeniu.",
   "decision": {
    "type": "",
    "decidedAt": "",
    "communicatedAt": "",
    "refundAmount": null,
    "refundedAt": "",
    "shippingCost": null,
    "lossCost": null,
    "goodsCondition": "",
    "restock": false
   },
   "photoIds": [],
   "history": [
    {
     "ts": "2026-11-17T10:41:00.000Z",
     "from": null,
     "to": "reported",
     "note": "Utworzono sprawę"
    },
    {
     "ts": "2026-11-19T12:17:00.000Z",
     "from": "reported",
     "to": "received",
     "note": ""
    }
   ],
   "notes": [],
   "createdAt": "2026-11-17T10:41:00.000Z",
   "updatedAt": "2026-11-19T12:17:00.000Z",
   "closedAt": null
  },
  {
   "id": "demo-rk-4",
   "register": "complaint",
   "number": "RK/2026/0004",
   "status": "decided",
   "reportedAt": "2026-11-12",
   "orderNumber": "48229",
   "orderDate": "2026-10-07",
   "deliveryDate": "2026-10-10",
   "customer": {
    "name": "Joanna Lewandowska",
    "email": "joanna.lewandowska2@example.pl",
    "phone": "+48 593 369 388",
    "address": {
     "street": "ul. Piotrkowska 11",
     "zip": "90-001",
     "city": "Łódź"
    },
    "bankAccount": ""
   },
   "product": {
    "name": "Kinkiet Loft metalowy czarny",
    "sku": "KIN-77",
    "quantity": 1,
    "lightSource": "",
    "powerW": null,
    "voltage": "",
    "brand": "",
    "serialOrBatch": ""
   },
   "reason": "broken_shade",
   "description": "Pęknięty klosz po dostawie, zdjęcia od klienta.",
   "decision": {
    "type": "exchange",
    "decidedAt": "2026-11-16",
    "communicatedAt": "",
    "refundAmount": null,
    "refundedAt": "",
    "shippingCost": 1899,
    "lossCost": 18900,
    "goodsCondition": "damaged",
    "restock": false
   },
   "photoIds": [],
   "history": [
    {
     "ts": "2026-11-12T10:35:00.000Z",
     "from": null,
     "to": "reported",
     "note": "Utworzono sprawę"
    },
    {
     "ts": "2026-11-14T12:59:00.000Z",
     "from": "reported",
     "to": "decided",
     "note": ""
    }
   ],
   "notes": [],
   "createdAt": "2026-11-12T10:35:00.000Z",
   "updatedAt": "2026-11-14T12:59:00.000Z",
   "closedAt": null
  },
  {
   "id": "demo-rk-5",
   "register": "complaint",
   "number": "RK/2026/0005",
   "status": "closed",
   "reportedAt": "2026-11-03",
   "orderNumber": "48231",
   "orderDate": "2026-10-08",
   "deliveryDate": "2026-10-11",
   "customer": {
    "name": "Jan Dąbrowski",
    "email": "jan.dabrowski82@example.pl",
    "phone": "+48 677 716 472",
    "address": {
     "street": "ul. Marszałkowska 10",
     "zip": "00-950",
     "city": "Warszawa"
    },
    "bankAccount": ""
   },
   "product": {
    "name": "Lampa wisząca Boho rattan 50 cm",
    "sku": "LW-BOHO-50",
    "quantity": 1,
    "lightSource": "",
    "powerW": null,
    "voltage": "",
    "brand": "",
    "serialOrBatch": ""
   },
   "reason": "transport_damage",
   "description": "Wymiana wysłana kurierem.",
   "decision": {
    "type": "exchange",
    "decidedAt": "2026-11-08",
    "communicatedAt": "2026-11-09",
    "refundAmount": null,
    "refundedAt": "",
    "shippingCost": null,
    "lossCost": 11900,
    "goodsCondition": "damaged",
    "restock": false
   },
   "photoIds": [],
   "history": [
    {
     "ts": "2026-11-03T10:45:00.000Z",
     "from": null,
     "to": "reported",
     "note": "Utworzono sprawę"
    },
    {
     "ts": "2026-11-05T12:16:00.000Z",
     "from": "reported",
     "to": "closed",
     "note": ""
    }
   ],
   "notes": [],
   "createdAt": "2026-11-03T10:45:00.000Z",
   "updatedAt": "2026-11-05T12:16:00.000Z",
   "closedAt": "2026-11-05T12:16:00.000Z"
  },
  {
   "id": "demo-rk-6",
   "register": "complaint",
   "number": "RK/2026/0006",
   "status": "closed",
   "reportedAt": "2026-10-19",
   "orderNumber": "48256",
   "orderDate": "2026-10-18",
   "deliveryDate": "2026-10-18",
   "customer": {
    "name": "Ewa Kozłowska",
    "email": "ewa.kozlowska96@example.pl",
    "phone": "+48 703 598 266",
    "address": {
     "street": "ul. Długa 19",
     "zip": "80-001",
     "city": "Gdańsk"
    },
    "bankAccount": ""
   },
   "product": {
    "name": "Kinkiet LED łazienkowy IP44",
    "sku": "KIN-LED-IP44",
    "quantity": 1,
    "lightSource": "",
    "powerW": null,
    "voltage": "",
    "brand": "",
    "serialOrBatch": ""
   },
   "reason": "defect",
   "description": "Reklamacja uznana, obniżka ceny.",
   "decision": {
    "type": "price_reduction",
    "decidedAt": "2026-10-29",
    "communicatedAt": "2026-10-30",
    "refundAmount": 3000,
    "refundedAt": "2026-10-31",
    "shippingCost": null,
    "lossCost": null,
    "goodsCondition": "",
    "restock": false
   },
   "photoIds": [],
   "history": [
    {
     "ts": "2026-10-19T10:48:00.000Z",
     "from": null,
     "to": "reported",
     "note": "Utworzono sprawę"
    },
    {
     "ts": "2026-10-21T12:14:00.000Z",
     "from": "reported",
     "to": "closed",
     "note": ""
    }
   ],
   "notes": [],
   "createdAt": "2026-10-19T10:48:00.000Z",
   "updatedAt": "2026-10-21T12:14:00.000Z",
   "closedAt": "2026-10-21T12:14:00.000Z"
  },
  {
   "id": "demo-rk-7",
   "register": "complaint",
   "number": "RK/2026/0007",
   "status": "closed",
   "reportedAt": "2026-11-06",
   "orderNumber": "48276",
   "orderDate": "2026-10-25",
   "deliveryDate": "2026-10-28",
   "customer": {
    "name": "Ewa Wiśniewska",
    "email": "ewa.wisniewska68@example.pl",
    "phone": "+48 791 954 932",
    "address": {
     "street": "ul. Marszałkowska 106",
     "zip": "00-950",
     "city": "Warszawa"
    },
    "bankAccount": ""
   },
   "product": {
    "name": "Lampa dziecięca Księżyc nocna",
    "sku": "LD-KSZ",
    "quantity": 1,
    "lightSource": "",
    "powerW": null,
    "voltage": "",
    "brand": "",
    "serialOrBatch": ""
   },
   "reason": "not_as_described",
   "description": "Odrzucona: opis zgodny ze stanem faktycznym.",
   "decision": {
    "type": "rejected",
    "decidedAt": "2026-11-11",
    "communicatedAt": "2026-11-12",
    "refundAmount": null,
    "refundedAt": "",
    "shippingCost": null,
    "lossCost": null,
    "goodsCondition": "",
    "restock": false
   },
   "photoIds": [],
   "history": [
    {
     "ts": "2026-11-06T10:01:00.000Z",
     "from": null,
     "to": "reported",
     "note": "Utworzono sprawę"
    },
    {
     "ts": "2026-11-08T12:04:00.000Z",
     "from": "reported",
     "to": "closed",
     "note": ""
    }
   ],
   "notes": [],
   "createdAt": "2026-11-06T10:01:00.000Z",
   "updatedAt": "2026-11-08T12:04:00.000Z",
   "closedAt": "2026-11-08T12:04:00.000Z"
  },
  {
   "id": "demo-rk-8",
   "register": "complaint",
   "number": "RK/2026/0008",
   "status": "waiting_customer",
   "reportedAt": "2026-11-15",
   "orderNumber": "48255",
   "orderDate": "2026-10-17",
   "deliveryDate": "2026-10-20",
   "customer": {
    "name": "Michał Łukasik",
    "email": "michal.lukasik58@example.pl",
    "phone": "+48 562 501 552",
    "address": {
     "street": "ul. Świdnicka 90",
     "zip": "50-100",
     "city": "Wrocław"
    },
    "bankAccount": ""
   },
   "product": {
    "name": "Lampa wisząca Boho rattan 50 cm",
    "sku": "LW-BOHO-50",
    "quantity": 1,
    "lightSource": "",
    "powerW": null,
    "voltage": "",
    "brand": "",
    "serialOrBatch": ""
   },
   "reason": "controller",
   "description": "Prosimy o film z działania pilota.",
   "decision": {
    "type": "",
    "decidedAt": "",
    "communicatedAt": "",
    "refundAmount": null,
    "refundedAt": "",
    "shippingCost": null,
    "lossCost": null,
    "goodsCondition": "",
    "restock": false
   },
   "photoIds": [],
   "history": [
    {
     "ts": "2026-11-15T10:25:00.000Z",
     "from": null,
     "to": "reported",
     "note": "Utworzono sprawę"
    },
    {
     "ts": "2026-11-17T12:06:00.000Z",
     "from": "reported",
     "to": "waiting_customer",
     "note": ""
    }
   ],
   "notes": [],
   "createdAt": "2026-11-15T10:25:00.000Z",
   "updatedAt": "2026-11-17T12:06:00.000Z",
   "closedAt": null
  }
 ],
 "photos": []
};

function shiftDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function shiftValue(v, days) {
  if (typeof v === 'string') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return shiftDays(v, days);
    if (/^\d{4}-\d{2}-\d{2}T/.test(v)) return new Date(Date.parse(v) + days * DAY_MS).toISOString();
    return v;
  }
  if (Array.isArray(v)) return v.map((x) => shiftValue(x, days));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shiftValue(x, days)]));
  return v;
}

/** Returns a backup object (same format as the JSON export) with dates moved to today. */
export function buildDemoBackup(today = new Date()) {
  const todayStr = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const days = Math.round((Date.parse(`${todayStr}T00:00:00Z`) - Date.parse(`${BASE_DAY}T00:00:00Z`)) / DAY_MS);
  return shiftValue(SAMPLE, days);
}
