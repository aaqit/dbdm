/* =========================================================================
   Master Data & Initial Seed — Donation Box Dept. (Dawateislami India)
   Contains full Region → State → Division hierarchy, Item catalog, Vendors,
   Address Book, and the 4 existing 2026 Demand Register records.
   ========================================================================= */

window.DBM = window.DBM || {};

window.DBM.DEFAULT_MASTERS = {
  regions: {
    "Ajmer Region": {
      "Gujarat": [
        "Ahmadabad Division",
        "Central Gujarat (Baroda) Division",
        "Kutch Division",
        "North Gujarat (Modasa) Division",
        "Saurashtra Division",
        "South Gujarat (Surat) Division"
      ],
      "Madhya Pradesh": [
        "Bhopal Division",
        "Chambal Division",
        "Gwalior Division",
        "Indore Division",
        "Jabalpur Division",
        "Narmadapuram Division",
        "Rewa Division",
        "Sagar Division",
        "Shahdol Division",
        "Ujjain Division"
      ],
      "Rajasthan": [
        "Ajmer Division",
        "Bharatpur Division",
        "Bikaner Division",
        "Jaipur Division",
        "Jaisalmer Division",
        "Jodhpur Division",
        "Kota Division",
        "Udaipur Division"
      ]
    },
    "Bengaluru Region": {
      "Goa": [
        "Goa Division"
      ],
      "Karnataka": [
        "Belgaum Division",
        "Bengaluru Division",
        "Gulbarga Division",
        "Mysuru Division"
      ],
      "Kerala": [
        "North Kerala Division"
      ],
      "Tamil Nadu": [
        "Chennai"
      ]
    },
    "Delhi Region": {
      "Bihar": [
        "Bihar Division",
        "Patna"
      ],
      "Delhi UT": [
        "Delhi Division"
      ],
      "Jammu & Kashmir (UT)": [
        "Jammu Division",
        "North Kashmir Division",
        "South Kashmir Division"
      ],
      "UP East": [
        "Allahabad (Prayagraj) Division",
        "Ayodhya Division",
        "Azamgarh Division",
        "Banaras Division",
        "Basti Division",
        "Chitrakoot Division",
        "Gonda Division",
        "Gorakhpur Division",
        "Jhansi Division",
        "Kanpur Division",
        "Lucknow Division",
        "Lucknow",
        "Mirzapur-UP Division"
      ],
      "UP West": [
        "Agra Division",
        "Aligarh Division",
        "Bareilly Division",
        "Meerut Division",
        "Moradabad Division"
      ],
      "Uttarakhand": [
        "Uttarakhand Division"
      ]
    },
    "Hyderabad Region": {
      "Andhra Pradesh": [
        "Anantapur Division",
        "Kurnool Division",
        "Vijayawada Division",
        "Vizag Division"
      ],
      "Telangana": [
        "Hyderabad Division",
        "Karimnagar Division",
        "Mahbubnagar Division",
        "Nizamabad Division",
        "Warangal Division"
      ]
    },
    "Kolkata Region": {
      "Assam": [
        "Assam Division"
      ],
      "Jharkhand": [
        "Kolhan (Tata Nagar) Division",
        "North Chotanagpur (Dhanbad) Division",
        "Palamu Division",
        "Santhal Pargana Division",
        "South Chotanagpur Division"
      ],
      "Odisha": [
        "Cuttack (Central) Division",
        "Northern Odisha (Sambalpur) Division"
      ],
      "West Bengal": [
        "Burdwan Division",
        "Jalpaiguri Division",
        "Kolkata Division",
        "Malda Division",
        "Medinipur Division",
        "Presidency Division"
      ]
    },
    "Mumbai Region": {
      "Chhattisgarh": [
        "Bilaspur Division",
        "Durg Division",
        "Raipur Division",
        "Surguja Division"
      ],
      "Maharashtra": [
        "Amravati Division",
        "Aurangabad Division",
        "Nagpur Division",
        "Nashik Division",
        "Pune Division"
      ],
      "Mumbai (MMR)": [
        "Mira Road Division",
        "Mumbai City Division",
        "Mumbai Eastern Division",
        "Mumbai Western",
        "Palghar Division",
        "Ratnagiri Division",
        "Thane Division"
      ]
    }
  },

  itemTypes: {
    "Appreciation letter": [
      "Appreciation letter"
    ],
    "Bottom": [
      "Bottom Blue",
      "Bottom Umoomi Box",
      "Bottom Mini Box",
      "Bottom Small Box"
    ],
    "BOX": [
      "Umoomi Box",
      "Mini Box",
      "Small Box",
      "Khusoosi Box"
    ],
    "Locks": [
      "Locks Elephant",
      "Locks Unique",
      "Lock Khusoosi"
    ],
    "Money Slider": [
      "Money Slider Blue",
      "Money Slider Umoomi Box",
      "Money Slider Mini Box",
      "Money Slider Small Box"
    ],
    "Plates": [
      "Plate Blue",
      "Plate Umoomi Box",
      "Plate Mini Box",
      "Plate Small Box"
    ],
    "Stickers": [
      "Stickers DB Logo",
      "Stickers Umoomi Box",
      "Stickers Mini Box",
      "Stickers Small Box",
      "Stickers Khusoosi"
    ]
  },

  vendors: [
    {
      name: "Smd Plastic Mumbai",
      city: "Mumbai",
      phone: "",
      email: "",
      notes: "Primary plastic BOX supplier"
    },
    {
      name: "Prabhat Industries",
      city: "",
      phone: "",
      email: "",
      notes: "Mini Box & Box supplier"
    },
    {
      name: "Ahmedabad Head Office",
      city: "Ahmedabad",
      phone: "",
      email: "",
      notes: "Head Office central stock"
    },
    {
      name: "A To Z Imran Mumbai",
      city: "Mumbai",
      phone: "",
      email: "",
      notes: "Accessories & hardware vendor"
    },
    {
      name: "Bachubhai Pakiwala & Co.",
      city: "",
      phone: "",
      email: "",
      notes: "Locks & packing supplier"
    }
  ],

  addressBook: [
    {
      id: "ADDR-001",
      label: "UP East — Mirzapur (Varanasi Billing)",
      region: "Delhi Region",
      state: "UP East",
      division: "Mirzapur-UP Division",
      pan: "AADTD2784M",
      contactName: "Shahniyaz Bhai",
      contactPhone: "9696776684",
      billingAddress: "DAWAT E ISLAMI HIND AADTD2784M\nMASJID BIBI ULFAT C, 19/90, MOHALLA LALAPURA KHUDE, VARANASI 220001 UTTAR PRADESH",
      shippingAddress: "DAWAT E ISLAMI HIND AADTD2784M\nProperty No.9/1/53, Rishi Tola, Fatehganj, Dalmandi, Faizabad, Ayodhya, Uttar Predesh-224001. Shahniyaz Bhai 9696776684"
    },
    {
      id: "ADDR-002",
      label: "UP East — Allahabad (Lucknow Billing)",
      region: "Delhi Region",
      state: "UP East",
      division: "Allahabad (Prayagraj) Division",
      pan: "AADTD2595A",
      contactName: "Shahniyaz Bhai",
      contactPhone: "9696776684",
      billingAddress: "DAWAT-E-ISLAMI HIND AADTD2595A\n205/267 Wazir Ganj 42 Nabiullah Road Chowk Lucknow-226003",
      shippingAddress: "DAWAT-E-ISLAMI HIND AADTD2595A\nProperty No.9/1/53, Rishi Tola, Fatehganj, Dalmandi, Faizabad, Ayodhya, Uttar Predesh-224001. Shahniyaz Bhai 9696776684"
    },
    {
      id: "ADDR-003",
      label: "Gujarat — Kutch (Bhuj / Gandhidham)",
      region: "Ajmer Region",
      state: "Gujarat",
      division: "Kutch Division",
      pan: "AABTG3055G",
      contactName: "Saiyed Hakimcha",
      contactPhone: "9879682746",
      billingAddress: "GULZARE MADINA COMMITTEE AABTG3055G\nSurvey No. 126, Ektanagar, Plot No. 15, Kidana, Ta. Gandhidham, Di. Kutchh",
      shippingAddress: "GULZARE MADINA COMMITTEE AABTG3055G\nFaizane Madina, Dhara Nagar, New Bakali Colony, Kodki Road, Bhuj-370001, Saiyed Hakimcha-9879682746"
    },
    {
      id: "ADDR-004",
      label: "Telangana — Hyderabad",
      region: "Hyderabad Region",
      state: "Telangana",
      division: "Hyderabad Division",
      pan: "AABTD5383Q",
      contactName: "Muzaffar Bhai",
      contactPhone: "9739786694",
      billingAddress: "DAWAT E ISLAMI A P [AABTD5383Q]\n19-4-370/A/19, CHIRAG ALI NAGAR, KISHAN BAGH, BAHADURPURA, HYDERABAD",
      shippingAddress: "DAWAT E ISLAMI A P [AABTD5383Q]\nFaizane Madina Rasheed Colony, Hasan Nagar, Hyderabad-500052, Muzaffar Bhai-9739786694"
    }
  ]
};

window.DBM.DEFAULT_DEMANDS = [
  {
    id: "DB-2026-0001",
    demandDate: "2026-03-31",
    vendor: "Smd Plastic Mumbai",
    region: "Delhi Region",
    state: "UP East",
    division: "Mirzapur-UP Division",
    billingAddress: "DAWAT E ISLAMI HIND AADTD2784M\nMASJID BIBI ULFAT C, 19/90, MOHALLA LALAPURA KHUDE, VARANASI 220001 UTTAR PRADESH",
    shippingAddress: "DAWAT E ISLAMI HIND AADTD2784M\nProperty No.9/1/53, Rishi Tola, Fatehganj, Dalmandi, Faizabad, Ayodhya, Uttar Predesh-224001. Shahniyaz Bhai 9696776684",
    itemType: "BOX",
    itemName: "Umoomi Box",
    demandQty: 2000,
    priority: "Normal",
    remarks: "Imported from 2026-2027 register (1st Delivery Date missing in original sheet)",
    deliveries: [
      {
        id: "DEL-1001",
        billDate: "2026-04-14",
        deliveryDate: "",
        qty: 2000,
        billNo: "",
        transportLr: "",
        remarks: "Historical entry — add actual delivery date"
      }
    ],
    createdAt: "2026-03-31T10:00:00.000Z",
    updatedAt: "2026-04-14T10:00:00.000Z"
  },
  {
    id: "DB-2026-0002",
    demandDate: "2026-03-31",
    vendor: "Smd Plastic Mumbai",
    region: "Delhi Region",
    state: "UP East",
    division: "Allahabad (Prayagraj) Division",
    billingAddress: "DAWAT-E-ISLAMI HIND AADTD2595A\n205/267 Wazir Ganj 42 Nabiullah Road Chowk Lucknow-226003",
    shippingAddress: "DAWAT-E-ISLAMI HIND AADTD2595A\nProperty No.9/1/53, Rishi Tola, Fatehganj, Dalmandi, Faizabad, Ayodhya, Uttar Predesh-224001. Shahniyaz Bhai 9696776684",
    itemType: "BOX",
    itemName: "Umoomi Box",
    demandQty: 1000,
    priority: "Normal",
    remarks: "Imported from 2026-2027 register (1st Delivery Date missing in original sheet)",
    deliveries: [
      {
        id: "DEL-1002",
        billDate: "2026-04-14",
        deliveryDate: "",
        qty: 1000,
        billNo: "",
        transportLr: "",
        remarks: "Historical entry — add actual delivery date"
      }
    ],
    createdAt: "2026-03-31T10:15:00.000Z",
    updatedAt: "2026-04-14T10:15:00.000Z"
  },
  {
    id: "DB-2026-0003",
    demandDate: "2026-04-10",
    vendor: "Prabhat Industries",
    region: "Ajmer Region",
    state: "Gujarat",
    division: "Kutch Division",
    billingAddress: "GULZARE MADINA COMMITTEE AABTG3055G\nSurvey No. 126, Ektanagar, Plot No. 15, Kidana, Ta. Gandhidham, Di. Kutchh",
    shippingAddress: "GULZARE MADINA COMMITTEE AABTG3055G\nFaizane Madina, Dhara Nagar, New Bakali Colony, Kodki Road, Bhuj-370001, Saiyed Hakimcha-9879682746",
    itemType: "BOX",
    itemName: "Mini Box",
    demandQty: 460,
    priority: "Normal",
    remarks: "Imported from 2026-2027 register (1st Delivery Date missing in original sheet)",
    deliveries: [
      {
        id: "DEL-1003",
        billDate: "2026-04-10",
        deliveryDate: "",
        qty: 460,
        billNo: "",
        transportLr: "",
        remarks: "Historical entry — add actual delivery date"
      }
    ],
    createdAt: "2026-04-10T09:30:00.000Z",
    updatedAt: "2026-04-10T09:30:00.000Z"
  },
  {
    id: "DB-2026-0004",
    demandDate: "2026-04-10",
    vendor: "Prabhat Industries",
    region: "Hyderabad Region",
    state: "Telangana",
    division: "Hyderabad Division",
    billingAddress: "DAWAT E ISLAMI A P [AABTD5383Q]\n19-4-370/A/19, CHIRAG ALI NAGAR, KISHAN BAGH, BAHADURPURA, HYDERABAD",
    shippingAddress: "DAWAT E ISLAMI A P [AABTD5383Q]\nFaizane Madina Rasheed Colony, Hasan Nagar, Hyderabad-500052, Muzaffar Bhai-9739786694",
    itemType: "BOX",
    itemName: "Mini Box",
    demandQty: 1000,
    priority: "Normal",
    remarks: "Imported from 2026-2027 register (1st Delivery Date missing in original sheet)",
    deliveries: [
      {
        id: "DEL-1004",
        billDate: "2026-04-30",
        deliveryDate: "",
        qty: 1000,
        billNo: "",
        transportLr: "",
        remarks: "Historical entry — add actual delivery date"
      }
    ],
    createdAt: "2026-04-10T11:00:00.000Z",
    updatedAt: "2026-04-30T11:00:00.000Z"
  }
];
