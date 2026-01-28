/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/currentRecord', 'N/search','N/encode', 'N/file', 'N/format', 'N/log', 'N/query', 'N/record', 'N/runtime', 'N/task','N/error'],
    /**
 * @param{currentRecord} currentRecord
 * @param{encode} encode
 * @param{file} file
 * @param{format} format
 * @param{log} log
 * @param{query} query
 * @param{record} record
 * @param{runtime} runtime
 * @param{task} task
 */
    (currentRecord, search, encode, file, format, log, query, record, runtime, task, error) => {
        /**
         * Defines the function that is executed at the beginning of the map/reduce process and generates the input data.
         * @param {Object} inputContext
         * @param {boolean} inputContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {Object} inputContext.ObjectRef - Object that references the input data
         * @typedef {Object} ObjectRef
         * @property {string|number} ObjectRef.id - Internal ID of the record instance that contains the input data
         * @property {string} ObjectRef.type - Type of the record instance that contains the input data
         * @returns {Array|Object|Search|ObjectRef|File|Query} The input data to use in the map/reduce process
         * @since 2015.2
         */


    // DEFINISCO LE VARIABILI GLOBALI:
        var nomeFileCorrente = '';
       // var filePrefix = 'Input_Vendor_';
        var folderToBeProcessed=390;
        var folderProcessed=391;
        var folderError=392;   
    // FINE VARIABILI GLOBALI

    // Per cercarei file all'interno di una cartella:
        function searchFile(folder) {
            var fileSearchObj = search.create({
                type: "file",
                filters: [
                    /*
                    ["name", "startswith", filename] ,
                                    "AND", */
                    ["folder","is",folder]
                ],
                columns: [
                    search.createColumn({
                        name: "name",
                        sort: search.Sort.ASC
                    }),
                    "folder",
                    "url",
                    "filetype"
                ]
            });

            var searchResult = fileSearchObj.run().getRange(0, 100);
            for (var i = 0; i < searchResult.length; i++) {
                var name = searchResult[i].getValue('name');
                var folder = searchResult[i].getValue('folder');
                var url = searchResult[i].getValue('url');
                var filetype = searchResult[i].getValue('filetype');
            }

            return searchResult;
        }
        // Per richiamarla: var filedetails = JSON.stringify(searchFile("TEST.csv")); Che restituisce un JSON da poter esplorare e utilizzare

        
        function handleErrorIfAny(summary)
        {
            var inputSummary = summary.inputSummary;
            var mapSummary = summary.mapSummary;
            var reduceSummary = summary.reduceSummary;

            log.debug({
                title: 'INPUT',
                details: inputSummary
            });
            log.debug({
                title: 'MAP',
                details: mapSummary
            });
            log.debug({
                title: 'REDUCE',
                details: reduceSummary
            });

            if (inputSummary.error)
            {
                var e = error.create({
                    name: 'INPUT_STAGE_FAILED',
                    message: inputSummary.error
                });
                log.debug({
                    title: 'INPUT_STAGE_FAILED',
                    details: e
                });
            }

            handleErrorInStage('map', mapSummary);
            handleErrorInStage('reduce', reduceSummary);
        }

        function handleErrorInStage(stage, summary)
        {
           var errorMsg = [];
           summary.errors.iterator().each(function(key, value) {
              var msg = 'Failed ID: ' + key + '. Error was: ' + JSON.parse(value).message + '\n';
              errorMsg.push(msg);
              return true;
           });
           if (errorMsg.length > 0) {
              var e = error.create({
                 name: 'FAILURE',
                 message: JSON.stringify(errorMsg)
              });
              log.error('Stage: ' + stage + ' failed', e);
           }
        }


        function codifica_country(nome_country){
            if(nome_country=="Afghanistan".toUpperCase()){var country="AF";}
            if(nome_country=="Aland Islands".toUpperCase()){var country="AX";}
            if(nome_country=="Albania".toUpperCase()){var country="AL";}
            if(nome_country=="Algeria".toUpperCase()){var country="DZ";}
            if(nome_country=="American Samoa".toUpperCase()){var country="AS";}
            if(nome_country=="Andorra".toUpperCase()){var country="AD";}
            if(nome_country=="Angola".toUpperCase()){var country="AO";}
            if(nome_country=="Anguilla".toUpperCase()){var country="AI";}
            if(nome_country=="Antarctica".toUpperCase()){var country="AQ";}
            if(nome_country=="Antigua and Barbuda".toUpperCase()){var country="AG";}
            if(nome_country=="Argentina".toUpperCase()){var country="AR";}
            if(nome_country=="Armenia".toUpperCase()){var country="AM";}
            if(nome_country=="Aruba".toUpperCase()){var country="AW";}
            if(nome_country=="Australia".toUpperCase()){var country="AU";}
            if(nome_country=="Austria".toUpperCase()){var country="AT";}
            if(nome_country=="Azerbaijan".toUpperCase()){var country="AZ";}
            if(nome_country=="Bahamas".toUpperCase()){var country="BS";}
            if(nome_country=="Bahrain".toUpperCase()){var country="BH";}
            if(nome_country=="Bangladesh".toUpperCase()){var country="BD";}
            if(nome_country=="Barbados".toUpperCase()){var country="BB";}
            if(nome_country=="Belarus".toUpperCase()){var country="BY";}
            if(nome_country=="Belgium".toUpperCase()){var country="BE";}
            if(nome_country=="Belize".toUpperCase()){var country="BZ";}
            if(nome_country=="Benin".toUpperCase()){var country="BJ";}
            if(nome_country=="Bermuda".toUpperCase()){var country="BM";}
            if(nome_country=="Bhutan".toUpperCase()){var country="BT";}
            if(nome_country=="Bolivia".toUpperCase()){var country="BO";}
            if(nome_country=="Bonaire Saint Eustatius and Saba".toUpperCase()){var country="BQ";}
            if(nome_country=="Bosnia and Herzegovina".toUpperCase()){var country="BA";}
            if(nome_country=="Botswana".toUpperCase()){var country="BW";}
            if(nome_country=="Bouvet Island".toUpperCase()){var country="BV";}
            if(nome_country=="Brazil".toUpperCase()){var country="BR";}
            if(nome_country=="British Indian Ocean Territory".toUpperCase()){var country="IO";}
            if(nome_country=="Brunei Darussalam".toUpperCase()){var country="BN";}
            if(nome_country=="Bulgaria".toUpperCase()){var country="BG";}
            if(nome_country=="Burkina Faso".toUpperCase()){var country="BF";}
            if(nome_country=="Burundi".toUpperCase()){var country="BI";}
            if(nome_country=="Cambodia".toUpperCase()){var country="KH";}
            if(nome_country=="Cameroon".toUpperCase()){var country="CM";}
            if(nome_country=="Canada".toUpperCase()){var country="CA";}
            if(nome_country=="Canary Islands".toUpperCase()){var country="IC";}
            if(nome_country=="Cape Verde".toUpperCase()){var country="CV";}
            if(nome_country=="Cayman Islands".toUpperCase()){var country="KY";}
            if(nome_country=="Central African Republic".toUpperCase()){var country="CF";}
            if(nome_country=="Ceuta and Melilla".toUpperCase()){var country="EA";}
            if(nome_country=="Chad".toUpperCase()){var country="TD";}
            if(nome_country=="Chile".toUpperCase()){var country="CL";}
            if(nome_country=="China".toUpperCase()){var country="CN";}
            if(nome_country=="Christmas Island".toUpperCase()){var country="CX";}
            if(nome_country=="Cocos (Keeling) Islands".toUpperCase()){var country="CC";}
            if(nome_country=="Colombia".toUpperCase()){var country="CO";}
            if(nome_country=="Comoros".toUpperCase()){var country="KM";}
            if(nome_country=="Congo Democratic Republic of".toUpperCase()){var country="CD";}
            if(nome_country=="Congo Republic of".toUpperCase()){var country="CG";}
            if(nome_country=="Cook Islands".toUpperCase()){var country="CK";}
            if(nome_country=="Costa Rica".toUpperCase()){var country="CR";}
            if(nome_country=="Cote d\u0027Ivoire".toUpperCase()){var country="CI";}
            if(nome_country=="Croatia/Hrvatska".toUpperCase()){var country="HR";}
            if(nome_country=="Cuba".toUpperCase()){var country="CU";}
            if(nome_country=="Curaçao".toUpperCase()){var country="CW";}
            if(nome_country=="Cyprus".toUpperCase()){var country="CY";}
            if(nome_country=="Czech Republic".toUpperCase()){var country="CZ";}
            if(nome_country=="Denmark".toUpperCase()){var country="DK";}
            if(nome_country=="Djibouti".toUpperCase()){var country="DJ";}
            if(nome_country=="Dominica".toUpperCase()){var country="DM";}
            if(nome_country=="Dominican Republic".toUpperCase()){var country="DO";}
            if(nome_country=="East Timor".toUpperCase()){var country="TL";}
            if(nome_country=="Ecuador".toUpperCase()){var country="EC";}
            if(nome_country=="Egypt".toUpperCase()){var country="EG";}
            if(nome_country=="El Salvador".toUpperCase()){var country="SV";}
            if(nome_country=="Equatorial Guinea".toUpperCase()){var country="GQ";}
            if(nome_country=="Eritrea".toUpperCase()){var country="ER";}
            if(nome_country=="Estonia".toUpperCase()){var country="EE";}
            if(nome_country=="Ethiopia".toUpperCase()){var country="ET";}
            if(nome_country=="Falkland Islands".toUpperCase()){var country="FK";}
            if(nome_country=="Faroe Islands".toUpperCase()){var country="FO";}
            if(nome_country=="Fiji".toUpperCase()){var country="FJ";}
            if(nome_country=="Finland".toUpperCase()){var country="FI";}
            if(nome_country=="France".toUpperCase()){var country="FR";}
            if(nome_country=="French Guiana".toUpperCase()){var country="GF";}
            if(nome_country=="French Polynesia".toUpperCase()){var country="PF";}
            if(nome_country=="French Southern Territories".toUpperCase()){var country="TF";}
            if(nome_country=="Gabon".toUpperCase()){var country="GA";}
            if(nome_country=="Gambia".toUpperCase()){var country="GM";}
            if(nome_country=="Georgia".toUpperCase()){var country="GE";}
            if(nome_country=="Germany".toUpperCase()){var country="DE";}
            if(nome_country=="Ghana".toUpperCase()){var country="GH";}
            if(nome_country=="Gibraltar".toUpperCase()){var country="GI";}
            if(nome_country=="Greece".toUpperCase()){var country="GR";}
            if(nome_country=="Greenland".toUpperCase()){var country="GL";}
            if(nome_country=="Grenada".toUpperCase()){var country="GD";}
            if(nome_country=="Guadeloupe".toUpperCase()){var country="GP";}
            if(nome_country=="Guam".toUpperCase()){var country="GU";}
            if(nome_country=="Guatemala".toUpperCase()){var country="GT";}
            if(nome_country=="Guernsey".toUpperCase()){var country="GG";}
            if(nome_country=="Guinea".toUpperCase()){var country="GN";}
            if(nome_country=="Guinea-Bissau".toUpperCase()){var country="GW";}
            if(nome_country=="Guyana".toUpperCase()){var country="GY";}
            if(nome_country=="Haiti".toUpperCase()){var country="HT";}
            if(nome_country=="Heard and McDonald Islands".toUpperCase()){var country="HM";}
            if(nome_country=="Holy See (City Vatican State)".toUpperCase()){var country="VA";}
            if(nome_country=="Honduras".toUpperCase()){var country="HN";}
            if(nome_country=="Hong Kong".toUpperCase()){var country="HK";}
            if(nome_country=="Hungary".toUpperCase()){var country="HU";}
            if(nome_country=="Iceland".toUpperCase()){var country="IS";}
            if(nome_country=="India".toUpperCase()){var country="IN";}
            if(nome_country=="Indonesia".toUpperCase()){var country="ID";}
            if(nome_country=="Iran (Islamic Republic of)".toUpperCase()){var country="IR";}
            if(nome_country=="Iraq".toUpperCase()){var country="IQ";}
            if(nome_country=="Ireland".toUpperCase()){var country="IE";}
            if(nome_country=="Isle of Man".toUpperCase()){var country="IM";}
            if(nome_country=="Israel".toUpperCase()){var country="IL";}
            if(nome_country=="Italy".toUpperCase()){var country="IT";}
            if(nome_country=="Jamaica".toUpperCase()){var country="JM";}
            if(nome_country=="Japan".toUpperCase()){var country="JP";}
            if(nome_country=="Jersey".toUpperCase()){var country="JE";}
            if(nome_country=="Jordan".toUpperCase()){var country="JO";}
            if(nome_country=="Kazakhstan".toUpperCase()){var country="KZ";}
            if(nome_country=="Kenya".toUpperCase()){var country="KE";}
            if(nome_country=="Kiribati".toUpperCase()){var country="KI";}
            if(nome_country=="Korea Democratic People\u0027s Republic".toUpperCase()){var country="KP";}
            if(nome_country=="Korea Republic of".toUpperCase()){var country="KR";}
            if(nome_country=="Kosovo".toUpperCase()){var country="XK";}
            if(nome_country=="Kuwait".toUpperCase()){var country="KW";}
            if(nome_country=="Kyrgyzstan".toUpperCase()){var country="KG";}
            if(nome_country=="Lao People\u0027s Democratic Republic".toUpperCase()){var country="LA";}
            if(nome_country=="Latvia".toUpperCase()){var country="LV";}
            if(nome_country=="Lebanon".toUpperCase()){var country="LB";}
            if(nome_country=="Lesotho".toUpperCase()){var country="LS";}
            if(nome_country=="Liberia".toUpperCase()){var country="LR";}
            if(nome_country=="Libya".toUpperCase()){var country="LY";}
            if(nome_country=="Liechtenstein".toUpperCase()){var country="LI";}
            if(nome_country=="Lithuania".toUpperCase()){var country="LT";}
            if(nome_country=="Luxembourg".toUpperCase()){var country="LU";}
            if(nome_country=="Macau".toUpperCase()){var country="MO";}
            if(nome_country=="Macedonia".toUpperCase()){var country="MK";}
            if(nome_country=="Madagascar".toUpperCase()){var country="MG";}
            if(nome_country=="Malawi".toUpperCase()){var country="MW";}
            if(nome_country=="Malaysia".toUpperCase()){var country="MY";}
            if(nome_country=="Maldives".toUpperCase()){var country="MV";}
            if(nome_country=="Mali".toUpperCase()){var country="ML";}
            if(nome_country=="Malta".toUpperCase()){var country="MT";}
            if(nome_country=="Marshall Islands".toUpperCase()){var country="MH";}
            if(nome_country=="Martinique".toUpperCase()){var country="MQ";}
            if(nome_country=="Mauritania".toUpperCase()){var country="MR";}
            if(nome_country=="Mauritius".toUpperCase()){var country="MU";}
            if(nome_country=="Mayotte".toUpperCase()){var country="YT";}
            if(nome_country=="Mexico".toUpperCase()){var country="MX";}
            if(nome_country=="Micronesia Federal State of".toUpperCase()){var country="FM";}
            if(nome_country=="Moldova Republic of".toUpperCase()){var country="MD";}
            if(nome_country=="Monaco".toUpperCase()){var country="MC";}
            if(nome_country=="Mongolia".toUpperCase()){var country="MN";}
            if(nome_country=="Montenegro".toUpperCase()){var country="ME";}
            if(nome_country=="Montserrat".toUpperCase()){var country="MS";}
            if(nome_country=="Morocco".toUpperCase()){var country="MA";}
            if(nome_country=="Mozambique".toUpperCase()){var country="MZ";}
            if(nome_country=="Myanmar (Burma)".toUpperCase()){var country="MM";}
            if(nome_country=="Namibia".toUpperCase()){var country="NA";}
            if(nome_country=="Nauru".toUpperCase()){var country="NR";}
            if(nome_country=="Nepal".toUpperCase()){var country="NP";}
            if(nome_country=="Netherlands".toUpperCase()){var country="NL";}
            if(nome_country=="Netherlands Antilles (Deprecated)".toUpperCase()){var country="8";}
            if(nome_country=="New Caledonia".toUpperCase()){var country="NC";}
            if(nome_country=="New Zealand".toUpperCase()){var country="NZ";}
            if(nome_country=="Nicaragua".toUpperCase()){var country="NI";}
            if(nome_country=="Niger".toUpperCase()){var country="NE";}
            if(nome_country=="Nigeria".toUpperCase()){var country="NG";}
            if(nome_country=="Niue".toUpperCase()){var country="NU";}
            if(nome_country=="Norfolk Island".toUpperCase()){var country="NF";}
            if(nome_country=="Northern Mariana Islands".toUpperCase()){var country="MP";}
            if(nome_country=="Norway".toUpperCase()){var country="NO";}
            if(nome_country=="Oman".toUpperCase()){var country="OM";}
            if(nome_country=="Pakistan".toUpperCase()){var country="PK";}
            if(nome_country=="Palau".toUpperCase()){var country="PW";}
            if(nome_country=="Panama".toUpperCase()){var country="PA";}
            if(nome_country=="Papua New Guinea".toUpperCase()){var country="PG";}
            if(nome_country=="Paraguay".toUpperCase()){var country="PY";}
            if(nome_country=="Peru".toUpperCase()){var country="PE";}
            if(nome_country=="Philippines".toUpperCase()){var country="PH";}
            if(nome_country=="Pitcairn Island".toUpperCase()){var country="PN";}
            if(nome_country=="Poland".toUpperCase()){var country="PL";}
            if(nome_country=="Portugal".toUpperCase()){var country="PT";}
            if(nome_country=="Puerto Rico".toUpperCase()){var country="PR";}
            if(nome_country=="Qatar".toUpperCase()){var country="QA";}
            if(nome_country=="Reunion Island".toUpperCase()){var country="RE";}
            if(nome_country=="Romania".toUpperCase()){var country="RO";}
            if(nome_country=="Russian Federation".toUpperCase()){var country="RU";}
            if(nome_country=="Rwanda".toUpperCase()){var country="RW";}
            if(nome_country=="Saint Barthélemy".toUpperCase()){var country="BL";}
            if(nome_country=="Saint Helena".toUpperCase()){var country="SH";}
            if(nome_country=="Saint Kitts and Nevis".toUpperCase()){var country="KN";}
            if(nome_country=="Saint Lucia".toUpperCase()){var country="LC";}
            if(nome_country=="Saint Martin".toUpperCase()){var country="MF";}
            if(nome_country=="Saint Vincent and the Grenadines".toUpperCase()){var country="VC";}
            if(nome_country=="Samoa".toUpperCase()){var country="WS";}
            if(nome_country=="San Marino".toUpperCase()){var country="SM";}
            if(nome_country=="Sao Tome and Principe".toUpperCase()){var country="ST";}
            if(nome_country=="Saudi Arabia".toUpperCase()){var country="SA";}
            if(nome_country=="Senegal".toUpperCase()){var country="SN";}
            if(nome_country=="Serbia".toUpperCase()){var country="RS";}
            if(nome_country=="Seychelles".toUpperCase()){var country="SC";}
            if(nome_country=="Sierra Leone".toUpperCase()){var country="SL";}
            if(nome_country=="Singapore".toUpperCase()){var country="SG";}
            if(nome_country=="Sint Maarten".toUpperCase()){var country="SX";}
            if(nome_country=="Slovak Republic".toUpperCase()){var country="SK";}
            if(nome_country=="Slovenia".toUpperCase()){var country="SI";}
            if(nome_country=="Solomon Islands".toUpperCase()){var country="SB";}
            if(nome_country=="Somalia".toUpperCase()){var country="SO";}
            if(nome_country=="South Africa".toUpperCase()){var country="ZA";}
            if(nome_country=="South Georgia".toUpperCase()){var country="GS";}
            if(nome_country=="South Sudan".toUpperCase()){var country="SS";}
            if(nome_country=="Spain".toUpperCase()){var country="ES";}
            if(nome_country=="Sri Lanka".toUpperCase()){var country="LK";}
            if(nome_country=="St. Pierre and Miquelon".toUpperCase()){var country="PM";}
            if(nome_country=="State of Palestine".toUpperCase()){var country="PS";}
            if(nome_country=="Sudan".toUpperCase()){var country="SD";}
            if(nome_country=="Suriname".toUpperCase()){var country="SR";}
            if(nome_country=="Svalbard and Jan Mayen Islands".toUpperCase()){var country="SJ";}
            if(nome_country=="Swaziland".toUpperCase()){var country="SZ";}
            if(nome_country=="Sweden".toUpperCase()){var country="SE";}
            if(nome_country=="Switzerland".toUpperCase()){var country="CH";}
            if(nome_country=="Syrian Arab Republic".toUpperCase()){var country="SY";}
            if(nome_country=="Taiwan".toUpperCase()){var country="TW";}
            if(nome_country=="Tajikistan".toUpperCase()){var country="TJ";}
            if(nome_country=="Tanzania".toUpperCase()){var country="TZ";}
            if(nome_country=="Thailand".toUpperCase()){var country="TH";}
            if(nome_country=="Togo".toUpperCase()){var country="TG";}
            if(nome_country=="Tokelau".toUpperCase()){var country="TK";}
            if(nome_country=="Tonga".toUpperCase()){var country="TO";}
            if(nome_country=="Trinidad and Tobago".toUpperCase()){var country="TT";}
            if(nome_country=="Tunisia".toUpperCase()){var country="TN";}
            if(nome_country=="Turkey".toUpperCase()){var country="TR";}
            if(nome_country=="Turkmenistan".toUpperCase()){var country="TM";}
            if(nome_country=="Turks and Caicos Islands".toUpperCase()){var country="TC";}
            if(nome_country=="Tuvalu".toUpperCase()){var country="TV";}
            if(nome_country=="Uganda".toUpperCase()){var country="UG";}
            if(nome_country=="Ukraine".toUpperCase()){var country="UA";}
            if(nome_country=="United Arab Emirates".toUpperCase()){var country="AE";}
            if(nome_country=="United Kingdom".toUpperCase()){var country="GB";}
            if(nome_country=="United States".toUpperCase()){var country="US";}
            if(nome_country=="Uruguay".toUpperCase()){var country="UY";}
            if(nome_country=="US Minor Outlying Islands".toUpperCase()){var country="UM";}
            if(nome_country=="Uzbekistan".toUpperCase()){var country="UZ";}
            if(nome_country=="Vanuatu".toUpperCase()){var country="VU";}
            if(nome_country=="Venezuela".toUpperCase()){var country="VE";}
            if(nome_country=="Vietnam".toUpperCase()){var country="VN";}
            if(nome_country=="Virgin Islands (British)".toUpperCase()){var country="VG";}
            if(nome_country=="Virgin Islands (USA)".toUpperCase()){var country="VI";}
            if(nome_country=="Wallis and Futuna".toUpperCase()){var country="WF";}
            if(nome_country=="Western Sahara".toUpperCase()){var country="EH";}
            if(nome_country=="Yemen".toUpperCase()){var country="YE";}
            if(nome_country=="Zambia".toUpperCase()){var country="ZM";}
            if(nome_country=="Zimbabwe".toUpperCase()){var country="ZW";}

            return country;

        }
         function search_ID(extID,recordType){
            try {
                var invoiceSearchObj = search.create({
                    type: recordType,
                    filters:
                    [
                    ["externalidstring","is",extID]
                    ],
                    columns:
                    [
                    search.createColumn({name: "internalid", label: "Internal ID"})
                    ]
                });
                // Quest a linea di comando richiede il permesso del ruolo al record Find Transaction nella subtab Transaction
                var searchResultCount = invoiceSearchObj.runPaged().count;
                log.debug("invoiceSearchObj result count",searchResultCount);
                var intID = '';
                invoiceSearchObj.run().each(function(result){
                    // .run().each has a limit of 4,000 results
                    intID=result.getValue({name: 'internalid'}); 
                    log.debug("risultato: ",result.getValue({name: 'internalid'}));
                    return true;
                });
                return intID;
            } catch (e) {
                log.error(e.name);
                return e.name;
            }
        }

        function Leggi_CSV(fileinternalid) {
            
            var statementFile = file.load({
                id: fileinternalid
            });

            log.debug({
                title: 'Contents File: ',
                details: statementFile.getContents()
            });
            
            var statementSegmentIterator = statementFile.getSegments({separator: "\n" }).iterator();
            statementSegmentIterator.each(function (segment) {
                log.debug({
                    title: 'STATEMENT TEXT',
                    // details: segment.value.replace('|', '') // Elimino i separatori
                    details: segment.value
                });
                return true;

            });


            /*

            var statementSegmentIterator = statementFile.getSegments({separator: '|'}).iterator();
            statementSegmentIterator.each(function (segment) {
                log.debug({
                    title: 'STATEMENT TEXT',
                    details: segment.value.replace('|', '') // Elimino i separatori
                });
                log.debug({
                    title: 'STATEMENT',
                    details: segment
                });
                
                return true;
            });
            
            // Load the file
            var invoiceFile = file.load({
                id: fileinternalid
            });

            // Obtain an iterator to process each line in the file
            var iterator = invoiceFile.lines.iterator();

            // Skip the first line, which is the CSV header line
            iterator.each(function () {return false;});

            // Process each line in the file
            iterator.each(function (line) {
                log.debug({
                    title: 'Linea',
                    details: line
                });
                // Update the total based on the line value
                var lineValues = line.value.split('|');
                var lineAmount = parseFloat(lineValues[1]);
                if (!lineAmount) {
                    throw error.create({
                        name: 'INVALID_INVOICE_FILE',
                        message: 'Invoice file contained non-numeric value for total: ' + lineValues[1]
                    });

                    total += lineAmount;
                    return true;
                }
            });

            // At this point, the total is 660.5
            log.debug({
                title: 'total',
                details: total
            });
            */
        }
       

        const getInputData = (inputContext) => {
           // Leggi_CSV(103051);
            
            var rec= new Array();
            var i=0;

            // DATA ODIERNA:
            var oggi = new Date();
            var dd = String(oggi.getDate()).padStart(2, '0');
            var mm = String(oggi.getMonth() + 1).padStart(2, '0'); //January is 0!
            var yyyy = oggi.getFullYear();

            var data_compress = dd+mm+yyyy;
            // FINE DATA

            // START TRY-CATCH
            try {

                var fileToProcessed = searchFile(folderToBeProcessed);
                log.debug({
                    title: 'fileToProcessed: ',
                    details: fileToProcessed
                });
                // Define global variable:
                nomeFileCorrente = fileToProcessed[0].getValue({name:"name"})

                // Load Current File:
                var statementFile = file.load({
                    id: '../TTG/filesToBeProcessed/'+nomeFileCorrente
                });
    
                statementFile.encoding = file.Encoding.UTF_8;

                log.debug({
                    title: 'Contents File: ',
                    details: statementFile.getContents()
                });

                var statementSegmentIterator = statementFile.getSegments({separator: "\n" }).iterator();
                statementSegmentIterator.each(function (segment) {
                    log.debug({
                        title: 'STATEMENT TEXT',
                        // details: segment.value.replace('|', '') // Elimino i separatori
                        details: segment.value
                    });
                    rec[i]=segment.value;
                    i+=1;
                    return true;                
                });
            } catch (e) {
                log.error(e.name);
                var contents_err = "Nome File,Descrizione Errore\n"+nomeFileCorrente.split('.')[0]+","+e.message+"\n";
                var fileObj = file.create({
					//To make each file unique and avoid overwriting, append date on the title
					name: 'ErrorFile - ' +nomeFileCorrente.split('.')[0]+'_'+data_compress,
					fileType: file.Type.CSV,
					contents: contents_err,
					description: 'File con gli errori di caricamento.',
					encoding: file.Encoding.UTF8,
					folder: 392 // ID della folder degli errori (da controllare nel passaggio in produzione)
    		    }); 
                //Save the CSV file
                var fileId = fileObj.save();
                log.debug('File ID...',fileId);
            }

            // Remove first and last elements
            rec.shift();
            rec.pop();

            // Get array
            return rec;
        }

        /**
         * Defines the function that is executed when the map entry point is triggered. This entry point is triggered automatically
         * when the associated getInputData stage is complete. This function is applied to each key-value pair in the provided
         * context.
         * @param {Object} mapContext - Data collection containing the key-value pairs to process in the map stage. This parameter
         *     is provided automatically based on the results of the getInputData stage.
         * @param {Iterator} mapContext.errors - Serialized errors that were thrown during previous attempts to execute the map
         *     function on the current key-value pair
         * @param {number} mapContext.executionNo - Number of times the map function has been executed on the current key-value
         *     pair
         * @param {boolean} mapContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {string} mapContext.key - Key to be processed during the map stage
         * @param {string} mapContext.value - Value to be processed during the map stage
         * @since 2015.2
         */

        const map = (mapContext) => {
            log.debug('SONO NEL MAPPING:');
    	
            var valorek= mapContext.key;
            log.debug({
                title: 'valorek: ', 
                details: valorek
                });   
            var ArrElement= mapContext.value;
            log.debug({
                title: 'ArrElement: ', 
                details: ArrElement
                });

            var Arr_campi = ArrElement.split('|');
            log.debug('Array Splittato');
            log.debug({
                title: 'Arr_campi: ', 
                details: Arr_campi
                });
            log.debug({
                title: 'Arr_campi[3]: ', 
                details: Arr_campi[3]
                });

            // TRY-CATCH:
            try {   
                if(!Arr_campi[3])  {
                    /*
                    throw error.create({
                        name: 'EXTERNAL ID IS EMPTY',
                        message: "External ID is a mandatory field. It can't be empty.",
                        notifyOff: true
                    });
                */
                    var exception_err="External ID is a mandatory field. It can't be empty.";
                    throw  exception_err;
                }

                log.debug({
                    title: 'dopo il throw'
                    });

                var internal_ID = search_ID(Arr_campi[3],'vendor');

                log.debug({
                    title: 'internal_ID: ', 
                    details: internal_ID
                    });

                // CREAZIONE RECORD:
                if(!internal_ID){
                    var r_Vendor = record.create({
                        type: 'vendor', 
                        isDynamic: true
                        });
                    log.debug('Creo un vendor');
                }
                // AGGIORNAMENTO RECORD
                else{
                    var r_Vendor = record.load({
                        type: 'vendor',
                        id: internal_ID,
                        isDynamic: false,
                    });
                    log.debug('Aggiorno un vendor');
                }

                // Campo non presente nel tracciato:
                r_Vendor.setValue('subsidiary', '3');
                

                // Stabilisco a priori che si tratti di una compagnia:
                r_Vendor.setValue('isperson', 'F');
                r_Vendor.setValue('externalid', Arr_campi[3]);           
                r_Vendor.setValue('companyname', Arr_campi[5]);
                r_Vendor.setValue('vatregnumber', Arr_campi[16]);
                r_Vendor.setValue('custentity_clu_il25', 102);
                r_Vendor.setValue('terms', 8);
                r_Vendor.setValue('custentity_ccs_consortium_code',Arr_campi[4]);
                r_Vendor.setValue('payablesaccount',220);
                r_Vendor.setValue('custentity_il_tax_rule',11);

                log.debug('Prima del campo email');
                // Seleziono il campo email:
                if(Arr_campi[26]){
                    r_Vendor.setValue('email', Arr_campi[26]);
                }
                else if(Arr_campi[25]){
                    r_Vendor.setValue('email', Arr_campi[25]);
                }
                log.debug('Dopo il campo email');

                // CREAZIONE:
                if(!internal_ID){
                    // Campi di linea: 
                    r_Vendor.selectNewLine({
                        sublistId: 'addressbook'
                    });
                    log.debug('Nuova linea Address');

                    r_Vendor.setCurrentSublistValue({ sublistId: 'addressbook', fieldId: 'defaultbilling', value: true });
                    
                    var subrecordAddress = r_Vendor.getCurrentSublistSubrecord({
                        sublistId: 'addressbook',
                        fieldId: 'addressbookaddress'
                    });
                    log.debug('Nuova subrecord');
                    /*
                    log.debug({
                        title: 'subrecordAddress: ', 
                        details: subrecordAddress
                        });
                    */
                } // FINE CREAZIONE
                // UPDATE:
                else{

                    r_Vendor.setSublistValue({
                        sublistId: 'addressbook',
                        fieldId: 'defaultbilling',
                        value: true,
                        line: 0
                    });
                    
                    var subrecordAddress = r_Vendor.getSublistSubrecord({
                        sublistId: 'addressbook',
                        fieldId: 'addressbookaddress',
                        line:0
                    });
                    log.debug('Nuova subrecord');
                    
                } // FINE UPDATE

                var country= codifica_country(Arr_campi[14]);
                log.debug({
                    title: 'country originale: ', 
                    details: Arr_campi[14]
                    });
                log.debug({
                    title: 'country sigla: ', 
                    details: country
                    });
                /*
                if(Arr_campi[14]=='FRANCE'){
                    var country='FR';
                }
                */
                subrecordAddress.setValue({ fieldId: 'override', value: false }); 
                log.debug('override');
                subrecordAddress.setValue({ fieldId: 'country', value: country });
                log.debug('country');
                subrecordAddress.setValue({ fieldId: 'addr1', value: Arr_campi[8] });
                log.debug('addr1');
                subrecordAddress.setValue({ fieldId: 'addr2', value: Arr_campi[9] });
                log.debug('addr2');
                subrecordAddress.setValue({ fieldId: 'city', value: Arr_campi[10] });
                log.debug('city');
                subrecordAddress.setValue({ fieldId: 'zip', value: Arr_campi[12] });
                log.debug('zip');
                subrecordAddress.setValue({ fieldId: 'state', value: Arr_campi[11] });
                log.debug('state preso dal campo District');
                
                log.debug('Prima di committare');
                
                // CREAZIONE: committo la linea solo se è nuova
                if(!internal_ID){
                    r_Vendor.commitLine({
                        sublistId: 'addressbook'
                    });
                    log.debug('Linea Committata');
                }
                

                //try {
                var r_VendorId = r_Vendor.save();
                log.debug('Record vendor creato. ', 'Id: ' + r_VendorId);
                
            } catch (e) {
                // log.error(e.name);
                log.debug({
                    title: 'error: ', 
                    details: e
                    });
                if(!e.message){
                    var error=e;
                    log.debug("e.message is undefined. Set error to e");
                }
                else{
                    var error=e.message;
                    log.debug("e.message is defined. Set error to e.message");
                }
                
            }

            // Passo solo gli errori:
            if (error) {
                log.debug("Sto settando gli errori");
                mapContext.write("Errore:", Arr_campi[3] + "," + error);
                log.debug({
                    title: "restituisco un errore:",
                    details: error
                    });
            }
      
        }

        /**
         * Defines the function that is executed when the reduce entry point is triggered. This entry point is triggered
         * automatically when the associated map stage is complete. This function is applied to each group in the provided context.
         * @param {Object} reduceContext - Data collection containing the groups to process in the reduce stage. This parameter is
         *     provided automatically based on the results of the map stage.
         * @param {Iterator} reduceContext.errors - Serialized errors that were thrown during previous attempts to execute the
         *     reduce function on the current group
         * @param {number} reduceContext.executionNo - Number of times the reduce function has been executed on the current group
         * @param {boolean} reduceContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {string} reduceContext.key - Key to be processed during the reduce stage
         * @param {List<String>} reduceContext.values - All values associated with a unique key that was passed to the reduce stage
         *     for processing
         * @since 2015.2
         */
        const reduce = (reduceContext) => {
            log.debug({
                title: 'Sono nel REDUCE:'
            });
            if (reduceContext.values.length > 0) {
                for (var i = 0; i < reduceContext.values.length; i++) {
                    reduceContext.write(reduceContext.key, reduceContext.values[i]);
                }
                log.debug({
                    title: 'reduceContext: ', 
                    details: reduceContext
                    });
             }
        }


        /**
         * Defines the function that is executed when the summarize entry point is triggered. This entry point is triggered
         * automatically when the associated reduce stage is complete. This function is applied to the entire result set.
         * @param {Object} summaryContext - Statistics about the execution of a map/reduce script
         * @param {number} summaryContext.concurrency - Maximum concurrency number when executing parallel tasks for the map/reduce
         *     script
         * @param {Date} summaryContext.dateCreated - The date and time when the map/reduce script began running
         * @param {boolean} summaryContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {Iterator} summaryContext.output - Serialized keys and values that were saved as output during the reduce stage
         * @param {number} summaryContext.seconds - Total seconds elapsed when running the map/reduce script
         * @param {number} summaryContext.usage - Total number of governance usage units consumed when running the map/reduce
         *     script
         * @param {number} summaryContext.yields - Total number of yields when running the map/reduce script
         * @param {Object} summaryContext.inputSummary - Statistics about the input stage
         * @param {Object} summaryContext.mapSummary - Statistics about the map stage
         * @param {Object} summaryContext.reduceSummary - Statistics about the reduce stage
         * @since 2015.2
         */
        const summarize = (summaryContext) => {

            // DATA ODIERNA:
            var oggi = new Date();
            var dd = String(oggi.getDate()).padStart(2, '0');
            var mm = String(oggi.getMonth() + 1).padStart(2, '0'); //January is 0!
            var yyyy = oggi.getFullYear();

            var data_oggi = mm + '/' + dd + '/' + yyyy;
            var data_compress = dd+mm+yyyy;
            // FINE DATA

            var fileToProcessed = searchFile(folderToBeProcessed);
            // Define global variable:
            nomeFileCorrente = fileToProcessed[0].getValue({name:"name"})

           var filename_noext =  nomeFileCorrente.split('.')[0];
           handleErrorIfAny(summaryContext);
           var totalRows = 0;
           var contents = 'Externalid,Descrizione Errore\n';
           var fileName = 'Error_'+filename_noext+'_'+data_compress;
           var folderInternalId = folderError;

           // Creazione del Content del file csv:
           summaryContext.output.iterator().each(function(key, value) {
              contents += (value + '\n');
              totalRows++;
              return true;
           });

           // If error Exists:
           if(contents!='Externalid,Descrizione Errore\n'){
                var fileObj = file.create({
                    name: fileName,
                    contents: contents,
                    folder: folderInternalId,
                    fileType: 'CSV'
                });
                fileObj.save();
           }
           

            log.audit('Total rows', totalRows);

            var statementFile = file.load({
                id: '../TTG/filesToBeProcessed/'+ nomeFileCorrente // global variable defined at the beginning
            });
            var fileId = statementFile.save();
            
            var fileInput = file.copy({
                id: fileId,
                folder: folderProcessed,
                conflictResolution: file.NameConflictResolution.RENAME_TO_UNIQUE
            });

            file.delete({
                id: fileId
            });

            // Search for new files:
            var res = searchFile(folderToBeProcessed);
            log.debug({
                title: 'res searchFile:', 
                details: res
                });

            if(res[0]) {
                const mapReduceScriptId = 'customscript_css_mr_create_vendors';
        
                var mrTask = task.create({
                    taskType: task.TaskType.MAP_REDUCE,
                    scriptId: mapReduceScriptId,
                    deploymentId: 'customdeploy_css_mr_create_vendors'
                });
    
                // Submit the map/reduce task
                var mrTaskId = mrTask.submit();
    
                log.debug({
                    title: 'mrTaskId: ', 
                    details: mrTaskId
                    });
            
                 
                } // IF SU results[0]
                else{
                    log.debug('NON HO ALTRI FILE DA ELABORARE. ESCO DAL CICLO DEI TASK');
                }

        }

        return {getInputData, map, reduce, summarize}

    });
