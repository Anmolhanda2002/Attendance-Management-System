module.exports=(sequelize,DataTypes)=>{
    const ExpenseType =sequelize.define('expense_types',{
        id:{
            type:DataTypes.INTEGER,
            primaryKey:true,
            autoIncrement:true
        },
        expense_type:{
            type:DataTypes.STRING,
            required:true
        },
    },{
        tableName:"expense_types",
        timeStamps:true
    })
    ExpenseType.associate = (models) => {
    ExpenseType.hasMany(models.Expense,{
      foreignKey: 'expense_type_id', as: 'expenses'
    })
  };

    return ExpenseType
}